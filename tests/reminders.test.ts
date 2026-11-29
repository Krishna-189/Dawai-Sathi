import { describe, expect, it } from 'vitest';
import {
  markDoseTaken,
  tickReminders,
  timeHHMMToMs,
  type Clock,
} from '../src/core/reminders';
import type { Dose } from '../src/store/types';

class FakeClock implements Clock {
  private ms: number;
  constructor(initialMs: number) {
    this.ms = initialMs;
  }
  now(): number {
    return this.ms;
  }
  advance(deltaMs: number): void {
    this.ms += deltaMs;
  }
}

function makeDose(): Dose {
  return {
    id: 'metformin__14:00',
    medicineId: 'metformin',
    medicineName: 'Metformin 500 mg',
    speechName: 'मेटफॉर्मिन',
    foodInstruction: 'Khaane ke baad',
    time: '14:00',
    period: 'Dopahar',
    status: 'pending',
    asks: 0,
  };
}

describe('reminders', () => {
  const config = { dayStartMs: 0, askGapMs: 15_000, maxAsks: 3 };

  it('asks up to 3 times at fixed gap then marks unconfirmed', () => {
    const clock = new FakeClock(timeHHMMToMs('13:59'));
    let doses = [makeDose()];

    // Before due time
    let res = tickReminders(doses, clock.now(), config);
    expect(res.events).toEqual([]);
    expect(res.doses[0].status).toBe('pending');

    // Reaches 14:00 -> Ask 1
    clock.advance(60_000);
    res = tickReminders(res.doses, clock.now(), config);
    expect(res.events).toEqual([{ type: 'ask', doseId: 'metformin__14:00', askNumber: 1 }]);
    expect(res.doses[0].status).toBe('asking');
    expect(res.doses[0].asks).toBe(1);

    // 10s later -> still ask 1
    clock.advance(10_000);
    res = tickReminders(res.doses, clock.now(), config);
    expect(res.events).toEqual([]);

    // +5s (15s total) -> Ask 2
    clock.advance(5_000);
    res = tickReminders(res.doses, clock.now(), config);
    expect(res.events).toEqual([{ type: 'ask', doseId: 'metformin__14:00', askNumber: 2 }]);
    expect(res.doses[0].asks).toBe(2);

    // +15s -> Ask 3
    clock.advance(15_000);
    res = tickReminders(res.doses, clock.now(), config);
    expect(res.events).toEqual([{ type: 'ask', doseId: 'metformin__14:00', askNumber: 3 }]);
    expect(res.doses[0].asks).toBe(3);

    // +15s -> unconfirmed
    clock.advance(15_000);
    res = tickReminders(res.doses, clock.now(), config);
    expect(res.events).toEqual([{ type: 'unconfirmed', doseId: 'metformin__14:00' }]);
    expect(res.doses[0].status).toBe('unconfirmed');
  });

  it('taken overrides unconfirmed at any time', () => {
    const clock = new FakeClock(timeHHMMToMs('14:00'));
    let doses = [makeDose()];

    doses = tickReminders(doses, clock.now(), config).doses;
    clock.advance(15_000);
    doses = tickReminders(doses, clock.now(), config).doses;
    clock.advance(15_000);
    doses = tickReminders(doses, clock.now(), config).doses;
    clock.advance(15_000);
    doses = tickReminders(doses, clock.now(), config).doses;
    expect(doses[0].status).toBe('unconfirmed');

    clock.advance(20_000);
    doses = markDoseTaken(doses, 'metformin__14:00', clock.now());
    expect(doses[0].status).toBe('taken');
    expect(doses[0].takenAt).toBe(clock.now());
  });
});
