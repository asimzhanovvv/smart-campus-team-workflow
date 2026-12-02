import type { Booking, CheckResult, Room } from '@/types';
import {
  MAX_DURATION_MINUTES,
  exceedsMaxDuration,
  isValidInterval,
  overlapsBooking,
  startsAtOrBeforeNow,
} from '@/lib/bookingRules';

export function formatTime(min: number): string {
  const clamped = Math.max(0, Math.min(1440, min));
  const h = Math.floor(clamped / 60);
  const m = Math.round(clamped % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

export function timeToMinutes(value: string): number | null {
  const match = /^(\d{2}):(\d{2})$/.exec(value);
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (h === 24 && m === 0) return 1440;
  if (h > 23 || m > 59) return null;
  return h * 60 + m;
}

/**
 * Evaluates a candidate booking interval against all acceptance criteria.
 * Returns an Available/Unavailable decision without mutating any booking data.
 */
export function checkAvailability(
  room: Room,
  roomBookings: Booking[],
  start: number,
  end: number,
  currentTime: number,
): CheckResult {
  const reasons: string[] = [];

  // AC1 — interval must be valid: 0 ≤ start < end ≤ DAY_END_MINUTES
  const intervalValid = isValidInterval(start, end);
  if (!intervalValid) {
    reasons.push(
      'Interval is invalid: start must be earlier than end, and both within 00:00–24:00.',
    );
  }

  // AC3 — room must not be blocked
  if (room.blocked) {
    reasons.push(`Room is blocked (${room.blockedReason ?? 'unavailable'}).`);
  }

  // Remaining checks only make sense on a valid interval
  if (intervalValid) {
    // AC1 (cont.) — start must be after the supplied current time
    if (startsAtOrBeforeNow(start, currentTime)) {
      reasons.push(`Start must be after the current time (${formatTime(currentTime)}).`);
    }

    // AC2 — booking may not exceed MAX_DURATION_MINUTES minutes
    if (exceedsMaxDuration(start, end)) {
      reasons.push(`Booking length is ${end - start} min; the maximum is ${MAX_DURATION_MINUTES} min.`);
    }

    // AC4 — no overlap with existing bookings (touching endpoints allowed)
    const overlaps = roomBookings.filter((b) => overlapsBooking(start, end, b));
    if (overlaps.length > 0) {
      const list = overlaps
        .map((o) => `${o.title} (${formatTime(o.start)}–${formatTime(o.end)})`)
        .join(', ');
      reasons.push(
        `Overlaps existing booking${overlaps.length > 1 ? 's' : ''}: ${list}.`,
      );
    }
  }

  return reasons.length === 0
    ? { status: 'available' }
    : { status: 'unavailable', reasons };
}
