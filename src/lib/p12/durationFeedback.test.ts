// Issue #2: regression test for a 121-minute request (Practice 13).
// Written by the reviewer before the fix, so it fails on the old message and passes after Issue #1.
import { describe, it, expect } from 'vitest';
import { checkP12 } from './rules';

const NOW = new Date('2026-12-02T15:00:00');

function run(durationMinutes: number) {
  return checkP12({ start: '2030-03-15T14:00', durationMinutes, roomBlocked: false, now: NOW });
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
