import { describe, it, expect } from 'vitest';
import { checkP12, parseStart, isValidDuration } from './rules';
import { P12_BOOKINGS } from './contract';

const NOW = new Date('2026-11-25T20:00:00');

function run(start: string, durationMinutes: number, roomBlocked = false) {
  return checkP12({ start, durationMinutes, roomBlocked, now: NOW });
}

describe('P12 checker — required cases (now = 2026-11-25T20:00)', () => {
  it('T1: 10:30/60 -> OK', () => {
    const r = run('2030-03-15T10:30', 60);
    expect(r.available).toBe(true);
    expect(r.reasonCode).toBe('OK');
  });

  it('T2: 09:30/60 -> OVERLAP (names the booking and its times)', () => {
    const r = run('2030-03-15T09:30', 60);
    expect(r.available).toBe(false);
    expect(r.reasonCode).toBe('OVERLAP');
    expect(r.message).toContain('Intro to Algorithms');
    expect(r.message).toContain('09:00');
    expect(r.message).toContain('10:00');
  });

  it('T3: 14:00/60 blocked -> ROOM_BLOCKED', () => {
    const r = run('2030-03-15T14:00', 60, true);
    expect(r.available).toBe(false);
    expect(r.reasonCode).toBe('ROOM_BLOCKED');
  });

  it('T4: 14:00/0 -> INVALID_DURATION', () => {
    const r = run('2030-03-15T14:00', 0);
    expect(r.available).toBe(false);
    expect(r.reasonCode).toBe('INVALID_DURATION');
  });

  it('T5: 14:00/121 -> INVALID_DURATION', () => {
    const r = run('2030-03-15T14:00', 121);
    expect(r.available).toBe(false);
    expect(r.reasonCode).toBe('INVALID_DURATION');
  });

  it('T6: 2025-01-10T10:00/60 -> START_NOT_FUTURE', () => {
    const r = run('2025-01-10T10:00', 60);
    expect(r.available).toBe(false);
    expect(r.reasonCode).toBe('START_NOT_FUTURE');
  });

  it('T7: 10:00/120 -> OK (touching endpoints not overlap)', () => {
    const r = run('2030-03-15T10:00', 120);
    expect(r.available).toBe(true);
    expect(r.reasonCode).toBe('OK');
  });

  it('T8: bookings deep-equal before/after all checks (AC5)', () => {
    const snapshot = P12_BOOKINGS.map((b) => ({
      id: b.id,
      title: b.title,
      start: b.start.getTime(),
      end: b.end.getTime(),
    }));

    run('2030-03-15T10:30', 60);
    run('2030-03-15T09:30', 60);
    run('2030-03-15T14:00', 60, true);
    run('2030-03-15T14:00', 0);
    run('2030-03-15T14:00', 121);
    run('2025-01-10T10:00', 60);
    run('2030-03-15T10:00', 120);

    const after = P12_BOOKINGS.map((b) => ({
      id: b.id,
      title: b.title,
      start: b.start.getTime(),
      end: b.end.getTime(),
    }));
    expect(after).toEqual(snapshot);
  });
});

describe('P12 checker — edge cases', () => {
  it('empty start -> INVALID_START', () => {
    const r = run('', 60);
    expect(r.reasonCode).toBe('INVALID_START');
    expect(r.available).toBe(false);
  });

  it('malformed start -> INVALID_START', () => {
    const r = run('not-a-date', 60);
    expect(r.reasonCode).toBe('INVALID_START');
  });

  it('1.5 minutes (non-integer) -> INVALID_DURATION', () => {
    const r = run('2030-03-15T14:00', 1.5);
    expect(r.reasonCode).toBe('INVALID_DURATION');
  });

  it('120 minutes (boundary) -> OK', () => {
    const r = run('2030-03-15T10:00', 120);
    expect(r.reasonCode).toBe('OK');
  });

  it('NaN duration -> INVALID_DURATION', () => {
    const r = run('2030-03-15T14:00', NaN);
    expect(r.reasonCode).toBe('INVALID_DURATION');
  });

  it('start exactly equal to now -> START_NOT_FUTURE', () => {
    const r = run('2026-11-25T20:00', 60);
    expect(r.reasonCode).toBe('START_NOT_FUTURE');
  });

  it('blocked room takes priority over overlap (order: ROOM_BLOCKED before OVERLAP)', () => {
    const r = run('2030-03-15T09:30', 60, true);
    expect(r.reasonCode).toBe('ROOM_BLOCKED');
  });

  it('touching booking end at 10:00 with start 10:00 is not overlap', () => {
    const r = run('2030-03-15T10:00', 60);
    expect(r.reasonCode).toBe('OK');
  });
});

describe('P12 helpers', () => {
  it('parseStart accepts a valid datetime-local string', () => {
    expect(parseStart('2030-03-15T10:30')?.getTime()).toBe(new Date('2030-03-15T10:30').getTime());
  });

  it('parseStart rejects empty / malformed strings', () => {
    expect(parseStart('')).toBeNull();
    expect(parseStart('2030-03-15')).toBeNull();
    expect(parseStart('garbage')).toBeNull();
  });

  it('isValidDuration boundary values', () => {
    expect(isValidDuration(0)).toBe(false);
    expect(isValidDuration(1)).toBe(true);
    expect(isValidDuration(120)).toBe(true);
    expect(isValidDuration(121)).toBe(false);
    expect(isValidDuration(1.5)).toBe(false);
    expect(isValidDuration(NaN)).toBe(false);
  });
});
