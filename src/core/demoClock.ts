import { timeHHMMToMs, type Clock } from './reminders';

export class DemoClock implements Clock {
  private currentMs: number;

  constructor(initialMs = 7 * 3_600_000 + 59 * 60_000) {
    this.currentMs = initialMs;
  }

  now(): number {
    return this.currentMs;
  }

  setTimeMs(ms: number): void {
    this.currentMs = ms;
  }

  setTimeHHMM(timeHHMM: string): void {
    this.currentMs = timeHHMMToMs(timeHHMM, 0);
  }

  /**
   * Jumps to 1 minute before the given HH:MM dose time (e.g. 08:00 -> 07:59, 14:00 -> 13:59).
   */
  jumpJustBefore(timeHHMM: string): void {
    const target = timeHHMMToMs(timeHHMM, 0);
    this.currentMs = Math.max(0, target - 60_000);
  }

  /**
   * Advances virtual time by deltaRealMs.
   * When approaching an upcoming pending dose within 60 virtual seconds,
   * accelerates the 1-minute countdown (30x) so 07:59 -> 08:00 takes ~2s,
   * then ticks at 1x speed so the 15s ask gap is real-time.
   */
  advance(deltaRealMs: number, nextPendingTimeHHMM?: string): number {
    if (deltaRealMs <= 0) return this.currentMs;

    if (nextPendingTimeHHMM) {
      const targetMs = timeHHMMToMs(nextPendingTimeHHMM, 0);
      const remaining = targetMs - this.currentMs;
      if (remaining > 0 && remaining <= 60_000) {
        const accelerated = deltaRealMs * 30;
        if (accelerated >= remaining) {
          this.currentMs = targetMs;
        } else {
          this.currentMs += accelerated;
        }
        return this.currentMs;
      }
    }

    this.currentMs += deltaRealMs;
    return this.currentMs;
  }
}

export function formatVirtualTime12h(msSinceMidnight: number): string {
  const totalMinutes = Math.floor(msSinceMidnight / 60_000) % (24 * 60);
  const h24 = Math.floor(totalMinutes / 60);
  const m = totalMinutes % 60;
  const suffix = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${suffix}`;
}

export function getRealDayStartMs(date = new Date()): number {
  const d = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  return d.getTime();
}
