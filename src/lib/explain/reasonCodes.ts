/**
 * deriveReasonCodes — mirrors the order of checks in checkAvailability
 * (src/lib/validation.ts) using only the pure predicates from bookingRules.ts.
 * Returns ['AVAILABLE'] when no rejection reason applies.
 */
import type { Booking, Room } from '@/types';
import {
  exceedsMaxDuration,
  isValidInterval,
  overlapsBooking,
  startsAtOrBeforeNow,
} from '@/lib/bookingRules';
import type { ReasonCode } from './contract';

export function deriveReasonCodes(
  room: Room,
  roomBookings: Booking[],
  start: number,
  end: number,
  currentTime: number,
): ReasonCode[] {
  const codes: ReasonCode[] = [];

  const intervalValid = isValidInterval(start, end);
  if (!intervalValid) {
    codes.push('INVALID_INTERVAL');
  }

  if (room.blocked) {
    codes.push('ROOM_BLOCKED');
  }

  if (intervalValid) {
    if (startsAtOrBeforeNow(start, currentTime)) {
      codes.push('PAST_START');
    }
    if (exceedsMaxDuration(start, end)) {
      codes.push('TOO_LONG');
    }
    const overlaps = roomBookings.some((b) => overlapsBooking(start, end, b));
    if (overlaps) {
      codes.push('OVERLAP');
    }
  }

  return codes.length === 0 ? ['AVAILABLE'] : codes;
}
