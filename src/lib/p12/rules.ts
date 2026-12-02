/**
 * Practice 12 — pure validation and availability logic (no React).
 *
 * The checker is deterministic and never mutates the bookings array.
 * First-match-wins order:
 *   INVALID_START -> START_NOT_FUTURE -> INVALID_DURATION
 *   -> ROOM_BLOCKED -> OVERLAP -> OK
 */
import {
  P12_BOOKINGS,
  MIN_DURATION_MINUTES,
  MAX_DURATION_MINUTES,
  type P12Input,
  type P12Result,
  type ReasonCode,
} from './contract';

const DATETIME_LOCAL_RE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/;

/** Parse a datetime-local string into a Date, or null if malformed/empty. */
export function parseStart(start: string): Date | null {
  if (typeof start !== 'string' || start.trim() === '' || !DATETIME_LOCAL_RE.test(start)) {
    return null;
  }
  const d = new Date(start);
  return Number.isNaN(d.getTime()) ? null : d;
}

/** True when duration is a whole number within the allowed range. */
export function isValidDuration(d: number): boolean {
  return typeof d === 'number' && Number.isInteger(d) && d >= MIN_DURATION_MINUTES && d <= MAX_DURATION_MINUTES;
}

function formatTime(d: Date): string {
  const h = String(d.getHours()).padStart(2, '0');
  const m = String(d.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

export function checkP12(input: P12Input): P12Result {
  // 1. INVALID_START — empty or malformed start
  const start = parseStart(input.start);
  if (!start) {
    return fail('INVALID_START', 'Start is missing or malformed. Use the date/time picker.');
  }

  // 2. START_NOT_FUTURE — start must be strictly after now
  if (start.getTime() <= input.now.getTime()) {
    return fail('START_NOT_FUTURE', 'Start must be in the future.');
  }

  // 3. INVALID_DURATION — must be a whole number 1..120
  if (!isValidDuration(input.durationMinutes)) {
    // Issue #1: a whole number above the maximum gets a specific message.
    // Same reason code and decision as before; only the text changes.
    if (Number.isInteger(input.durationMinutes) && input.durationMinutes > MAX_DURATION_MINUTES) {
      return fail('INVALID_DURATION', tooLongMessage(input.durationMinutes));
    }
    return fail(
      'INVALID_DURATION',
      `Duration must be a whole number between ${MIN_DURATION_MINUTES} and ${MAX_DURATION_MINUTES} minutes.`,
    );
  }

  // 4. ROOM_BLOCKED
  if (input.roomBlocked) {
    return fail('ROOM_BLOCKED', 'The room is blocked and cannot be booked.');
  }

  // 5. OVERLAP — start < b.end && end > b.start (touching ends are NOT overlap)
  const end = new Date(start.getTime() + input.durationMinutes * 60_000);
  const overlap = P12_BOOKINGS.find(
    (b) => start.getTime() < b.end.getTime() && end.getTime() > b.start.getTime(),
  );
  if (overlap) {
    return fail(
      'OVERLAP',
      `Overlaps existing booking "${overlap.title}" (${formatTime(overlap.start)}–${formatTime(overlap.end)}).`,
    );
  }

  // 6. OK
  return { available: true, reasonCode: 'OK', message: 'The room is available for the requested interval.' };
}

/** Feedback for a whole-number duration above MAX_DURATION_MINUTES (Issue #1). */
export function tooLongMessage(durationMinutes: number): string {
  return (
    `Duration is too long: ${durationMinutes} minutes requested, ` +
    `the maximum is ${MAX_DURATION_MINUTES} minutes (2 hours). ` +
    `Choose ${MAX_DURATION_MINUTES} minutes or less.`
  );
}

function fail(reasonCode: ReasonCode, message: string): P12Result {
  return { available: false, reasonCode, message };
}
