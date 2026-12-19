/** Formatting for the calendar's clock times ("2026-12-18T15:00:00"), which are already in the business's zone. */
export const WEEKDAYS = [
  ["mon", "Monday"],
  ["tue", "Tuesday"],
  ["wed", "Wednesday"],
  ["thu", "Thursday"],
  ["fri", "Friday"],
  ["sat", "Saturday"],
  ["sun", "Sunday"],
] as const;

export function clockTime(moment: string): string {
  return new Date(moment).toLocaleTimeString("en-IN", { hour: "numeric", minute: "2-digit" });
}

export function longDate(day: string): string {
  return new Date(`${day}T00:00`).toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" });
}

export function addDays(day: string, count: number): string {
  // Midday in UTC, so that no zone or clock change can move it to another date.
  return new Date(Date.parse(`${day}T12:00Z`) + count * 86_400_000).toISOString().slice(0, 10);
}

/** For the server's own timestamps, which are in UTC even when they don't say so. */
export function timestamp(value: string): string {
  const moment = new Date(/Z|[+-]\d\d:\d\d$/.test(value) ? value : `${value}Z`);
  return moment.toLocaleString("en-IN", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit" });
}
