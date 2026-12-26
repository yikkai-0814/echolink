/** The greeting for an hour of the day (0 to 23): child home and teacher dashboard. */
export function greetingFor(hour: number): string {
  if (hour < 12) return 'Good morning';
  return hour < 18 ? 'Good afternoon' : 'Good evening';
}
