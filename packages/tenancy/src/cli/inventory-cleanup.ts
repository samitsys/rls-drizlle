type InventoryPrimaryFailure = { readonly failed: false }
  | { readonly failed: true; readonly reason: unknown };
type InventoryReadOutcome = { readonly ok: true; readonly text: string }
  | { readonly ok: false; readonly reason: unknown };
type InventoryCloseOutcome = { readonly ok: true }
  | { readonly ok: false; readonly reason: unknown };

/** Private diagnostic only. Neither reason is projected into CLI output. */
export class InventoryCleanupError extends Error {
  constructor(readonly primaryFailure: InventoryPrimaryFailure, readonly cleanupReason: unknown) {
    super('INVENTORY_FILE_CLEANUP_FAILED');
  }
}

/** Only for an already-open inventory handle; no acquisition, retry or second close. */
export async function readInventoryAndClose(read: () => Promise<string>, close: () => Promise<void>): Promise<string> {
  let primary: InventoryReadOutcome;
  try { primary = { ok: true, text: await read() }; }
  catch (reason: unknown) { primary = { ok: false, reason }; }

  let cleanup: InventoryCloseOutcome;
  try { await close(); cleanup = { ok: true }; }
  catch (reason: unknown) { cleanup = { ok: false, reason }; }

  if (!cleanup.ok) {
    const primaryFailure: InventoryPrimaryFailure = primary.ok
      ? { failed: false } : { failed: true, reason: primary.reason };
    throw new InventoryCleanupError(primaryFailure, cleanup.reason);
  }
  if (!primary.ok) throw primary.reason;
  return primary.text;
}
