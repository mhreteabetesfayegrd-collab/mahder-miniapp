/**
 * "Lock when hidden" would otherwise fire when the phone camera, file picker or
 * share sheet covers the app, discarding the form the user is filling in.
 * Calling allowBriefHide() right before opening one permits a single short hide.
 */
export const BRIEF_HIDE_MS = 2 * 60_000;

let allowedUntilMs = 0;

export function allowBriefHide(nowMs = Date.now()): void {
  allowedUntilMs = nowMs + BRIEF_HIDE_MS;
}

export function cancelBriefHide(): void {
  allowedUntilMs = 0;
}

/** Returns the deadline for the current hide (0 = lock immediately) and uses up the allowance. */
export function consumeBriefHide(nowMs = Date.now()): number {
  const deadline = allowedUntilMs > nowMs ? allowedUntilMs : 0;
  allowedUntilMs = 0;
  return deadline;
}
