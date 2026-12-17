import { drizzle, type PostgresJsDatabase } from "drizzle-orm/postgres-js";
import postgres, { type Sql } from "postgres";
import * as schema from "./schema";

export type Database = PostgresJsDatabase<typeof schema>;
/** The handle passed to a `db.transaction(...)` callback. */
export type Transaction = Parameters<Parameters<Database["transaction"]>[0]>[0];

/**
 * `prepare: false` keeps this compatible with Supabase's transaction pooler,
 * which serverless deployments (Vercel) should use.
 *
 * `$client` is the underlying pool, there for scripts that must close it to exit.
 */
export function createDatabase(databaseUrl: string): Database & { $client: Sql } {
  const client = postgres(databaseUrl, { prepare: false, max: 5 });
  return drizzle(client, { schema });
}
