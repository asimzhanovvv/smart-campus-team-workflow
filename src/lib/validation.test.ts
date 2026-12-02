import { describe, it, expect } from 'vitest';
import { checkAvailability, timeToMinutes } from './validation';
import {
  exceedsMaxDuration,
  isValidInterval,
  overlapsBooking,
  startsAtOrBeforeNow,
} from './bookingRules';
import { rooms, bookings } from '@/data';
import type { Booking, CheckResult, Room } from '@/types';

const CURRENT_TIME = 540;

function makeRoom(overrides: Partial<Room> = {}): Room {
  return {
    id: 'room-1',
    name: 'Aurora',
    building: 'North Wing',
    capacity: 8,
    blocked: false,
    ...overrides,
  };
}

function makeBooking(overrides: Partial<Booking> = {}): Booking {
  return {
    id: 'booking-1',
    roomId: 'room-1',
    start: 600,
    end: 660,
    title: 'Daily Standup',
    owner: 'ada@example.com',
    ...overrides,
  };
}

function snapshot(value: unknown): string {
  return JSON.stringify(value);
}

function expectAvailable(result: CheckResult): void {
  expect(result).toEqual({ status: 'available' });
}

function expectUnavailable(result: CheckResult, expectedReasons: string[]): void {
  expect(result.status).toBe('unavailable');
  if (result.status === 'unavailable') {
    expect(Array.isArray(result.reasons)).toBe(true);
    expect(result.reasons).toHaveLength(expectedReasons.length);
    const joined = result.reasons.join('; ');
    for (const expected of expectedReasons) {
      expect(joined).toContain(expected);
    }
  }
}

interface CaseOptions {
  roomOverrides?: Partial<Room>;
  bookings?: Booking[];
  expectedReasons?: string[];
}

function runCase(
  id: string,
  start: number,
  end: number,
  expected: 'available' | 'unavailable',
  options?: CaseOptions,
): void {
  it(`${id}: ${start}-${end} => ${expected}`, () => {
    const room = makeRoom(options?.roomOverrides);
    const bookings = options?.bookings ?? [makeBooking()];

    const bookingSnapshot = snapshot(bookings);
    const roomSnapshot = snapshot(room);

    const result = checkAvailability(room, bookings, start, end, CURRENT_TIME);

    if (expected === 'available') {
      expectAvailable(result);
    } else {
      expectUnavailable(result, options?.expectedReasons ?? []);
    }

    expect(snapshot(bookings)).toBe(bookingSnapshot);
    expect(snapshot(room)).toBe(roomSnapshot);
  });
}

const REASON = {
  invalidInterval: 'Interval is invalid',
  startAfterNow: 'Start must be after the current time',
  tooLong: 'Booking length is',
  blocked: 'Room is blocked',
  overlap: 'Overlaps existing booking',
} as const;

describe('checkAvailability — default fixture (currentTime=540, booking 600-660)', () => {
  // AC4 — touching / overlap boundaries
  runCase('T01', 660, 720, 'available');
  runCase('T08', 570, 600, 'available');
  runCase('T09', 630, 690, 'unavailable', { expectedReasons: [REASON.overlap] });
  runCase('T10', 570, 690, 'unavailable', { expectedReasons: [REASON.overlap] });
  runCase('T11', 615, 645, 'unavailable', { expectedReasons: [REASON.overlap] });
  runCase('T12', 600, 660, 'unavailable', { expectedReasons: [REASON.overlap] });
  runCase('T14', 630, 690, 'available', { bookings: [] });

  // AC1 — interval validity / current time
  runCase('T02', 540, 570, 'unavailable', { expectedReasons: [REASON.startAfterNow] });
  runCase('T03', 720, 720, 'unavailable', { expectedReasons: [REASON.invalidInterval] });
  runCase('T04', 750, 720, 'unavailable', { expectedReasons: [REASON.invalidInterval] });
  runCase('T05', 1380, 1441, 'unavailable', { expectedReasons: [REASON.invalidInterval] });

  // AC2 — duration limits
  runCase('T06', 720, 840, 'available');
  runCase('T07', 720, 841, 'unavailable', { expectedReasons: [REASON.tooLong] });

  // AC3 — blocked room
  runCase('T13', 660, 720, 'unavailable', {
    roomOverrides: { blocked: true, blockedReason: 'maintenance' },
    expectedReasons: [REASON.blocked],
  });

  // AC1 boundary — end exactly 24:00 (1440) is valid
  runCase('T15', 1320, 1440, 'available');

  // AC1 boundary — one minute after now, touching before existing booking
  runCase('T16', 541, 600, 'available');
});

describe('AC5 — bookings immutability across repeated checks', () => {
  it('AC5: bookings deep-equal a pre-made copy after several checks', () => {
    const bookings: Booking[] = [
      makeBooking({ id: 'b1', start: 600, end: 660, title: 'Standup', owner: 'ada@example.com' }),
      makeBooking({ id: 'b2', start: 700, end: 780, title: 'Review', owner: 'bob@example.com' }),
    ];
    const before = JSON.parse(JSON.stringify(bookings)) as Booking[];
    const room = makeRoom();

    checkAvailability(room, bookings, 540, 570, CURRENT_TIME);
    checkAvailability(room, bookings, 660, 720, CURRENT_TIME);
    checkAvailability(room, bookings, 690, 700, CURRENT_TIME);
    checkAvailability(room, bookings, 550, 800, CURRENT_TIME);
    checkAvailability(room, bookings, 720, 840, CURRENT_TIME);

    expect(bookings).toEqual(before);
  });
});

describe('T17 — timeToMinutes parser', () => {
  it("T17: timeToMinutes('24:00') === 1440 and timeToMinutes('24:01') === null", () => {
    expect(timeToMinutes('24:00')).toBe(1440);
    expect(timeToMinutes('24:01')).toBeNull();
  });

  it("T17b: timeToMinutes('') === null (empty input rejected)", () => {
    expect(timeToMinutes('')).toBeNull();
  });

  it("T17c: timeToMinutes('7:00') === null (single-digit hour rejected)", () => {
    expect(timeToMinutes('7:00')).toBeNull();
  });
});

describe('T18 — package.json has no Supabase dependency', () => {
  it('T18: @supabase/supabase-js is absent from dependencies and devDependencies', async () => {
    const pkg = (await import('../../package.json')) as {
      dependencies?: Record<string, string>;
      devDependencies?: Record<string, string>;
    };
    expect(pkg.dependencies?.['@supabase/supabase-js']).toBeUndefined();
    expect(pkg.devDependencies?.['@supabase/supabase-js']).toBeUndefined();
  });
});

describe('bookingRules — pure predicates', () => {
  it('exceedsMaxDuration: exactly 120 min is allowed (AC2), 121 min is rejected', () => {
    expect(exceedsMaxDuration(720, 840)).toBe(false); // 120 min
    expect(exceedsMaxDuration(720, 841)).toBe(true); // 121 min
  });

  it('startsAtOrBeforeNow: start equal to now is rejected (AC1), start after now is allowed', () => {
    expect(startsAtOrBeforeNow(540, 540)).toBe(true); // equal -> past
    expect(startsAtOrBeforeNow(541, 540)).toBe(false); // one minute after now
  });

  it('overlapsBooking: touching endpoints is not an overlap (AC4), a straddle is', () => {
    const booking = makeBooking({ start: 600, end: 660 });
    expect(overlapsBooking(660, 720, booking)).toBe(false); // touches at end
    expect(overlapsBooking(570, 600, booking)).toBe(false); // touches at start
    expect(overlapsBooking(630, 690, booking)).toBe(true); // straddles
  });

  it('isValidInterval: reversed/equal intervals invalid, 00:00-24:00 span valid (AC1)', () => {
    expect(isValidInterval(720, 720)).toBe(false);
    expect(isValidInterval(750, 720)).toBe(false);
    expect(isValidInterval(1380, 1441)).toBe(false); // end past 24:00
    expect(isValidInterval(0, 1440)).toBe(true);
    expect(isValidInterval(1320, 1440)).toBe(true); // end exactly 24:00 valid
  });
});

describe('Regression on real fixtures — AC1-AC5 against src/data.ts', () => {
  // Deep-copy the real fixtures; checkAvailability must leave them byte-identical (AC5).
  const roomsCopy = JSON.parse(JSON.stringify(rooms)) as Room[];
  const bookingsCopy = JSON.parse(JSON.stringify(bookings)) as Booking[];
  const NOW = 500;

  it('AC1: past start (start <= currentTime) is unavailable', () => {
    const room = rooms.find((r) => r.id === 'r1')!;
    const rb = bookings.filter((b) => b.roomId === 'r1');
    const res = checkAvailability(room, rb, 480, 540, NOW); // 480 <= 500
    expect(res.status).toBe('unavailable');
  });

  it('AC1: reversed interval (start >= end) is unavailable', () => {
    const room = rooms.find((r) => r.id === 'r1')!;
    const rb = bookings.filter((b) => b.roomId === 'r1');
    const res = checkAvailability(room, rb, 720, 720, NOW);
    expect(res.status).toBe('unavailable');
  });

  it('AC2: 121-minute duration is unavailable (120 is the max)', () => {
    const room = rooms.find((r) => r.id === 'r1')!;
    const rb = bookings.filter((b) => b.roomId === 'r1');
    // 600-721 = 121 min, starts after now, touches existing b1 at 600 (allowed)
    const res = checkAvailability(room, rb, 600, 721, NOW);
    expect(res.status).toBe('unavailable');
  });

  it('AC3: blocked room (r2) is unavailable regardless of a free slot', () => {
    const room = rooms.find((r) => r.id === 'r2')!;
    const rb = bookings.filter((b) => b.roomId === 'r2');
    const res = checkAvailability(room, rb, 510, 570, NOW);
    expect(res.status).toBe('unavailable');
  });

  it('AC4: a request straddling an existing booking is unavailable', () => {
    const room = rooms.find((r) => r.id === 'r1')!;
    const rb = bookings.filter((b) => b.roomId === 'r1'); // b1: 540-600
    const res = checkAvailability(room, rb, 570, 660, NOW);
    expect(res.status).toBe('unavailable');
  });

  it('AC4: a request that only touches endpoints is available', () => {
    const room = rooms.find((r) => r.id === 'r1')!;
    const rb = bookings.filter((b) => b.roomId === 'r1'); // b1: 540-600, b2: 720-780
    const res = checkAvailability(room, rb, 600, 720, NOW); // touches b1 end and b2 start
    expect(res).toEqual({ status: 'available' });
  });

  it('AC5: real rooms and bookings are deep-equal a pre-made copy after several checks', () => {
    const room = rooms.find((r) => r.id === 'r1')!;
    const rb = bookings.filter((b) => b.roomId === 'r1');
    checkAvailability(room, rb, 600, 720, NOW); // available
    checkAvailability(room, rb, 540, 600, NOW); // past + overlap
    checkAvailability(room, rb, 600, 841, NOW); // too long
    checkAvailability(room, rb, 720, 720, NOW); // invalid
    expect(rooms).toEqual(roomsCopy);
    expect(bookings).toEqual(bookingsCopy);
  });
});
