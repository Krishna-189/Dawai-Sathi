import type { Dose } from '../store/types';

export interface Clock {
  now(): number;
}

export interface ReminderConfig {
  dayStartMs?: number;
  askGapMs: number;
  maxAsks: number;
}

export type ReminderEvent =
  | { type: 'ask'; doseId: string; askNumber: number }
  | { type: 'unconfirmed'; doseId: string };

export function timeHHMMToMs(timeHHMM: string, dayStartMs = 0): number {
  const [hStr, mStr] = timeHHMM.split(':');
  const h = Number.parseInt(hStr, 10);
  const m = Number.parseInt(mStr, 10);
  if (Number.isNaN(h) || Number.isNaN(m)) {
    return dayStartMs;
  }
  return dayStartMs + h * 3_600_000 + m * 60_000;
}

export function getNextPendingDose(doses: Dose[]): Dose | undefined {
  return doses.find((d) => d.status === 'pending');
}

export function getActiveAskingDose(doses: Dose[]): Dose | undefined {
  return doses.find((d) => d.status === 'asking');
}

export function getUnconfirmedDose(doses: Dose[]): Dose | undefined {
  return doses.find((d) => d.status === 'unconfirmed');
}

/**
 * Pure reminder state machine step with injectable clock timestamp `nowMs`.
 * - pending -> asking (ask 1) when nowMs >= scheduled time and no other dose is asking
 * - asking -> asking (ask 2, 3) every `askGapMs`
 * - asking -> unconfirmed after `maxAsks` asks plus one `askGapMs` without answer
 */
export function tickReminders(
  doses: Dose[],
  nowMs: number,
  config: ReminderConfig
): { doses: Dose[]; events: ReminderEvent[] } {
  const dayStartMs = config.dayStartMs ?? 0;
  const events: ReminderEvent[] = [];
  let hasActiveAsking = doses.some((d) => d.status === 'asking');

  const nextDoses = doses.map((dose) => {
    if (dose.status === 'taken' || dose.status === 'unconfirmed') {
      return dose;
    }

    if (dose.status === 'asking') {
      const lastAskAt = dose.lastAskAt ?? nowMs;
      if (nowMs - lastAskAt >= config.askGapMs) {
        if (dose.asks >= config.maxAsks) {
          events.push({ type: 'unconfirmed', doseId: dose.id });
          hasActiveAsking = false;
          return {
            ...dose,
            status: 'unconfirmed' as const,
            alertedAt: nowMs,
          };
        }
        const nextAsk = dose.asks + 1;
        events.push({ type: 'ask', doseId: dose.id, askNumber: nextAsk });
        return {
          ...dose,
          asks: nextAsk,
          lastAskAt: nowMs,
        };
      }
      return dose;
    }

    // status === 'pending'
    const dueMs = timeHHMMToMs(dose.time, dayStartMs);
    if (!hasActiveAsking && nowMs >= dueMs) {
      hasActiveAsking = true;
      events.push({ type: 'ask', doseId: dose.id, askNumber: 1 });
      return {
        ...dose,
        status: 'asking' as const,
        asks: 1,
        lastAskAt: nowMs,
      };
    }

    return dose;
  });

  return { doses: nextDoses, events };
}

/**
 * Marks a dose as taken at any point (pending, asking, or unconfirmed).
 */
export function markDoseTaken(doses: Dose[], doseId: string, nowMs: number): Dose[] {
  return doses.map((dose) => {
    if (dose.id !== doseId) return dose;
    return {
      ...dose,
      status: 'taken',
      takenAt: nowMs,
    };
  });
}
