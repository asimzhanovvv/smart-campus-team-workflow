// Issue #2: regression tests for duration feedback (Practice 13).
// Step 2 added the 121-minute case before the fix (it failed on the old message).
// Step 4 (after PR review) adds the 0 / 120 boundaries, the retests from Task #04
// and a check that the fictional bookings stay unchanged.
import { describe, it, expect } from 'vitest';
import { checkP12 } from './rules';
import { P12_BOOKINGS } from './contract';

const NOW = new Date('2026-12-02T15:00:00');
const OLD_GENERIC = 'Duration must be a whole number between 1 and 120 minutes.';

function run(durationMinutes: number, start = '2030-03-15T14:00', roomBlocked = false) {
  return checkP12({ start, durationMinutes, roomBlocked, now: NOW });
}

function snapshot() {
  return P12_BOOKINGS.map((b) => ({
    id: b.id,
    title: b.title,
    start: b.start.getTime(),
    end: b.end.getTime(),
  }));
}

describe('Issue #2: 121-minute duration feedback', () => {
  it('121 min is still unavailable with the same reason code (decision unchanged)', () => {
    const r = run(121);
    expect(r.available).toBe(false);
    expect(r.reasonCode).toBe('INVALID_DURATION');
  });

  it('121 min message names the requested length and the 120-minute maximum', () => {
    const r = run(121);
    expect(r.message).toMatch(/too long/i);
    expect(r.message).toContain('121 minutes');
    expect(r.message).toContain('120 minutes');
  });
});

describe('Issue #2 (after review): boundaries 0 / 120 / 121', () => {
  it('0 min keeps the old generic message (out of scope of Issue #1, see Issue #4)', () => {
    const r = run(0);
    expect(r.reasonCode).toBe('INVALID_DURATION');
    expect(r.message).toBe(OLD_GENERIC);
  });

  it('1.5 min (not a whole number) keeps the old generic message', () => {
    const r = run(1.5);
    expect(r.reasonCode).toBe('INVALID_DURATION');
    expect(r.message).toBe(OLD_GENERIC);
  });

  it('120 min is the maximum and is still available', () => {
    const r = run(120);
    expect(r.available).toBe(true);
    expect(r.reasonCode).toBe('OK');
  });

  it('a very long request (1440 min) gets the same clear message', () => {
    const r = run(1440);
    expect(r.reasonCode).toBe('INVALID_DURATION');
    expect(r.message).toContain('1440 minutes requested');
  });
});

describe('Issue #2 (after review): retests, decisions unchanged', () => {
  it('overlap 09:30 / 60 is still OVERLAP', () => {
    expect(run(60, '2030-03-15T09:30').reasonCode).toBe('OVERLAP');
  });

  it('blocked room 14:00 / 60 is still ROOM_BLOCKED', () => {
    expect(run(60, '2030-03-15T14:00', true).reasonCode).toBe('ROOM_BLOCKED');
  });

  it('adjacent interval 10:00 / 120 (touches B1 end and B2 start) is still OK', () => {
    expect(run(120, '2030-03-15T10:00').reasonCode).toBe('OK');
  });

  it('first-match order is unchanged: 121 min on a blocked room reports INVALID_DURATION', () => {
    expect(run(121, '2030-03-15T14:00', true).reasonCode).toBe('INVALID_DURATION');
  });

  it('fictional bookings are unchanged after 0, 120 and 121 minute checks (AC5)', () => {
    const before = snapshot();
    run(0);
    run(120);
    run(121);
    run(121, '2030-03-15T09:30', true);
    expect(snapshot()).toEqual(before);
    expect(P12_BOOKINGS).toHaveLength(2);
  });
});
