import type { Booking } from '@/types';

export const MAX_DURATION_MINUTES = 120;
export const DAY_END_MINUTES = 1440;

export function isValidInterval(start: number, end: number): boolean {
  return start >= 0 && end <= DAY_END_MINUTES && start < end;
}

export function startsAtOrBeforeNow(start: number, currentTime: number): boolean {
  return start <= currentTime;
}

export function exceedsMaxDuration(start: number, end: number): boolean {
  return end - start > MAX_DURATION_MINUTES;
}

export function overlapsBooking(start: number, end: number, booking: Booking): boolean {
  return start < booking.end && end > booking.start;
}
