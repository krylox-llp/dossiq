/**
 * Recomputes `documents.unresolved_placeholders` from the stored draft content.
 *
 * The count is derived data: `countPlaceholders` is the only definition of
 * what counts as blank (the Placeholders are TipTap nodes inside JSONB, so SQL
 * cannot count them), and it is what every write seam stores. Dossiers created
 * before those seams stored the count still hold the column's default 0, which
 * makes their dashboards under-report blanks. This script recomputes the count
 * for those rows and writes it back, without touching `updated_at` or
 * `updated_by`: the count is bookkeeping, not a user edit.
 *
 * Every row is considered, whatever its `source`: `content` always holds the
 * written draft (an uploaded or linked PDF keeps it, and switching back with
 * `useDraft` makes it visible again), and the write seams set the count on all
 * of them. Filtering to `source = 'draft'` would leave the rest stale.
 *
 * Dry run by default; `--apply` writes. Idempotent: a second run updates none.
 *
 *   DATABASE_URL=... pnpm db:backfill-placeholders
 *   DATABASE_URL=... pnpm db:backfill-placeholders --apply
 */
import { asc, eq, sql } from "drizzle-orm";
import { countPlaceholders } from "@/domain/draftContent";
import { createDatabase } from "@/infrastructure/db/client";
import { documents, dossiers } from "@/infrastructure/db/schema";

/** Rows per UPDATE statement; content is up to 1 MB, so keep statements modest. */
const UPDATE_BATCH = 100;

const KNOWN_FLAGS = ["--apply"];

interface Row {
  readonly id: string;
  readonly productName: string;
  readonly title: string;
  readonly content: unknown;
  readonly stored: number;
}

interface Change extends Row {
  readonly next: number;
}

function fail(message: string): never {
  console.error(`backfill-placeholder-counts: ${message}`);
  process.exit(1);
}

function parseFlags(argv: readonly string[]): { apply: boolean } {
  // `pnpm <script> -- --apply` forwards the separator as an argument.
  const flags = argv.filter((arg) => arg !== "--");
  const unknown = flags.filter((arg) => !KNOWN_FLAGS.includes(arg));
  if (unknown.length > 0) fail(`unknown argument(s): ${unknown.join(" ")} (only --apply is accepted)`);
  return { apply: flags.includes("--apply") };
}

function pad(value: string, width: number): string {
  return value.padEnd(width);
}

function printTable(changes: readonly Change[]): void {
  const header = ["document", "dossier", "title", "old", "new", "delta"];
  const rows = changes.map((change) => [
    change.id,
    change.productName,
    change.title,
    String(change.stored),
    String(change.next),
    change.next > change.stored ? `+${change.next - change.stored}` : String(change.next - change.stored),
  ]);
  const widths = header.map((cell, column) => Math.max(cell.length, ...rows.map((row) => [...row[column]].length)));
  const line = (cells: readonly string[]) => cells.map((cell, column) => pad(cell, widths[column])).join("  ");

  console.log(line(header));
  console.log(line(widths.map((width) => "-".repeat(width))));
  for (const row of rows) console.log(line(row));
}

async function main(): Promise<void> {
  const { apply } = parseFlags(process.argv.slice(2));
  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) fail("DATABASE_URL is not set (the Postgres connection string of the target database)");

  const db = createDatabase(databaseUrl);
  try {
    // Trashed Dossiers are included: restoring one must not resurrect a wrong count.
    const rows: Row[] = await db
      .select({
        id: documents.id,
        productName: dossiers.productName,
        title: documents.title,
        content: documents.content,
        stored: documents.unresolvedPlaceholders,
      })
      .from(documents)
      .innerJoin(dossiers, eq(dossiers.id, documents.dossierId))
      .orderBy(asc(dossiers.productName), asc(documents.title), asc(documents.id));

    const changes: Change[] = rows.flatMap((row) => {
      const next = countPlaceholders(row.content);
      return next === row.stored ? [] : [{ ...row, next }];
    });

    console.log(`${rows.length} documents scanned, ${changes.length} with a stale count.`);
    if (changes.length === 0) {
      console.log("Nothing to do.");
      return;
    }
    printTable(changes);

    if (!apply) {
      const total = changes.reduce((sum, change) => sum + (change.next - change.stored), 0);
      console.log(`Dry run: ${changes.length} row(s) would be updated, ${total} placeholder(s) added to the stored counts. Re-run with --apply to write.`);
      return;
    }

    let updated = 0;
    let skipped = 0;
    for (let start = 0; start < changes.length; start += UPDATE_BATCH) {
      const batch = changes.slice(start, start + UPDATE_BATCH);
      // Compare-and-swap on the content we counted: a Document edited between
      // the read and the write keeps its own (now correct) count.
      const values = sql.join(
        batch.map(
          (change) =>
            sql`(${change.id}::uuid, ${change.stored}::integer, ${change.next}::integer, ${JSON.stringify(change.content)}::jsonb)`,
        ),
        sql`, `,
      );
      const result = await db.execute(sql`
        update ${documents} as d
        set unresolved_placeholders = v.placeholders
        from (values ${values}) as v(id, stored, placeholders, content)
        where d.id = v.id and d.unresolved_placeholders = v.stored and d.content = v.content
        returning d.id
      `);
      updated += result.length;
      skipped += batch.length - result.length;
    }

    console.log(`Updated ${updated} row(s).`);
    if (skipped > 0) console.log(`Skipped ${skipped} row(s) changed since they were read; re-run to pick them up.`);
  } finally {
    await db.$client.end();
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exit(1);
});
