/**
 * Practice 12 checker — shared types, constants, and frozen fixture bookings.
 *
 * Fictional data only. One room ("Aurora 101") with two fixed read-only
 * bookings on 2030-03-15. The bookings array is frozen so callers can never
 * mutate it (AC5).
 */

export type ReasonCode =
  | 'OK'
  | 'OVERLAP'
  | 'ROOM_BLOCKED'
  | 'START_NOT_FUTURE'
  | 'INVALID_DURATION'
  | 'INVALID_START';

export interface P12Booking {
  id: string;
  title: string;
  start: Date;
  end: Date;
}

export interface P12Input {
  /** datetime-local string, e.g. "2030-03-15T10:30". */
  start: string;
  durationMinutes: number;
  roomBlocked: boolean;
  /** Reference "now" — real clock in the UI, injected in tests. */
  now: Date;
}

export interface P12Result {
  available: boolean;
  reasonCode: ReasonCode;
  message: string;
}

export const ROOM_NAME = 'Aurora 101';
export const MIN_DURATION_MINUTES = 1;
export const MAX_DURATION_MINUTES = 120;
export const BOOKING_DATE = '2030-03-15';

/**
 * Frozen, read-only fixture bookings (local time).
 * B1: Intro to Algorithms  09:00–10:00
 * B2: Faculty Sync         12:00–13:00
 */
export const P12_BOOKINGS: readonly P12Booking[] = Object.freeze([
  Object.freeze({
    id: 'B1',
    title: 'Intro to Algorithms',
    start: new Date('2030-03-15T09:00:00'),
    end: new Date('2030-03-15T10:00:00'),
  }),
  Object.freeze({
    id: 'B2',
    title: 'Faculty Sync',
    start: new Date('2030-03-15T12:00:00'),
    end: new Date('2030-03-15T13:00:00'),
  }),
]);
