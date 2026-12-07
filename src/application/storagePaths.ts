/**
 * Storage layout. Everything a sandbox owns lives under its own prefix, so
 * clean-up can delete the prefix.
 */
import type { SandboxId } from "@/domain/ids";

export interface LibraryVersionPath {
  readonly sandboxId: SandboxId;
  /** Unique per Library Document (not the database id, which does not exist yet). */
  readonly documentKey: string;
  readonly versionNumber: number;
  readonly fileName: string;
}

export const storagePaths = {
  sandboxPrefix: (sandboxId: SandboxId) => `sandboxes/${sandboxId}/`,
  libraryVersion: ({ sandboxId, documentKey, versionNumber, fileName }: LibraryVersionPath) =>
    `sandboxes/${sandboxId}/library/${documentKey}/v${versionNumber}/${fileName}`,
};
