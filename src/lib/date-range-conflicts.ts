export interface BookedDateRange {
  from: string; // inclusive arrival YYYY-MM-DD
  to: string;   // exclusive departure YYYY-MM-DD
  roomId?: string;
  roomNo?: string;
}

/**
 * Checks whether two half-open date ranges [aFrom, aTo) and [bFrom, bTo) overlap.
 * Supports adjacent turnover stays (e.g. checking out on another guest's arrival date).
 */
export function dateRangesOverlap(
  aFrom: string,
  aTo: string,
  bFrom: string,
  bTo: string
): boolean {
  if (!aFrom || !aTo || !bFrom || !bTo) return false;
  if (aTo <= aFrom || bTo <= bFrom) return false;
  return bFrom < aTo && bTo > aFrom;
}

/**
 * Returns the first booked range overlapping [from, to), or null when completely clear.
 */
export function findOverlappingBookedRange(
  from: string,
  to: string,
  bookedRanges: readonly BookedDateRange[]
): BookedDateRange | null {
  for (const range of bookedRanges) {
    if (dateRangesOverlap(from, to, range.from, range.to)) {
      return range;
    }
  }
  return null;
}

/**
 * Returns true if the given day (YYYY-MM-DD) is an occupied night within any booked range.
 */
export function isDayReservedNight(
  dayYmd: string,
  bookedRanges: readonly BookedDateRange[]
): boolean {
  return bookedRanges.some((range) => dayYmd >= range.from && dayYmd < range.to);
}

/**
 * Returns the earliest booked check-in date strictly after checkInYmd,
 * representing the latest valid check-out date for a stay starting at checkInYmd.
 */
export function getLatestValidCheckoutYmd(
  checkInYmd: string,
  bookedRanges: readonly BookedDateRange[]
): string | null {
  let earliest: string | null = null;
  for (const range of bookedRanges) {
    if (range.from > checkInYmd && (earliest === null || range.from < earliest)) {
      earliest = range.from;
    }
  }
  return earliest;
}
