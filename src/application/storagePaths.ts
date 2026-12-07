/**
 * Storage layout. Everything a sandbox owns lives under its own prefix, so
 * clean-up can delete the prefix.
 */
export const storagePaths = {
  sandboxPrefix: (sandboxId: string) => `sandboxes/${sandboxId}/`,
  /** `documentKey` is unique per Library Document (not the database id, which does not exist yet). */
  libraryVersion: (sandboxId: string, documentKey: string, versionNumber: number, fileName: string) =>
    `sandboxes/${sandboxId}/library/${documentKey}/v${versionNumber}/${fileName}`,
};
