import { describe, expect, it } from 'vitest';
import {
  buildScheduleFromMedicines,
  getInitialDoseTimesForMedicine,
  needsUserTimeInput,
} from '../src/core/schedule';
import type { Medicine } from '../src/store/types';

describe('schedule', () => {
  it('maps morning to 08:00 and builds sorted doses for confirmed medicines', () => {
    const meds: Medicine[] = [
      {
        id: 'med-1',
        name: 'Telmisartan 40 mg',
        speechName: 'टेल्मिसार्टन',
        dosage: '40 mg',
        timeOfDay: 'morning',
        frequency: 'daily',
        foodInstruction: 'Khaane ke baad',
        doseTimes: getInitialDoseTimesForMedicine({
          doseTimes: [],
          timeOfDay: 'morning',
        }),
        sourceText: 'Morning',
        confirmed: true,
      },
      {
        id: 'med-2',
        name: 'Metformin 500 mg',
        speechName: 'मेटफॉर्मिन',
        dosage: '500 mg',
        timeOfDay: 'afternoon_night',
        frequency: 'daily',
        foodInstruction: 'Khaane ke baad',
        doseTimes: ['21:00', '14:00'],
        sourceText: 'Afternoon and night',
        confirmed: true,
      },
    ];

    const doses = buildScheduleFromMedicines(meds);
    expect(doses.map((d) => `${d.medicineId}:${d.time}:${d.period}`)).toEqual([
      'med-1:08:00:Subah',
      'med-2:14:00:Dopahar',
      'med-2:21:00:Raat',
    ]);
  });

  it('never guesses missing time and flags it as needing user input', () => {
    const med: Medicine = {
      id: 'missing',
      name: 'Atorvastatin 10 mg',
      speechName: 'एटोरवास्टेटिन',
      dosage: '10 mg',
      timeOfDay: null,
      frequency: null,
      foodInstruction: 'Khaane ke baad',
      doseTimes: getInitialDoseTimesForMedicine({
        doseTimes: [],
        timeOfDay: null,
      }),
      sourceText: 'No time',
      confirmed: true,
    };

    expect(med.doseTimes).toEqual([]);
    expect(needsUserTimeInput(med)).toBe(true);
    expect(buildScheduleFromMedicines([med])).toEqual([]);
  });

  it('ignores unconfirmed medicines', () => {
    const med: Medicine = {
      id: 'unconfirmed-med',
      name: 'Telmisartan 40 mg',
      speechName: 'टेल्मिसार्टन',
      dosage: '40 mg',
      timeOfDay: 'morning',
      frequency: 'daily',
      foodInstruction: 'Khaane ke baad',
      doseTimes: ['08:00'],
      sourceText: 'Morning',
      confirmed: false,
    };

    expect(buildScheduleFromMedicines([med])).toEqual([]);
  });
});
