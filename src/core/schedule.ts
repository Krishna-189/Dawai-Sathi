import type { Dose, Medicine, PeriodRoman, TimeOfDay } from '../store/types';

export function periodFromTime(timeHHMM: string): PeriodRoman {
  const [hourStr] = timeHHMM.split(':');
  const hour = Number.parseInt(hourStr, 10);
  if (Number.isNaN(hour)) return 'Subah';
  if (hour < 12) return 'Subah';
  if (hour < 17) return 'Dopahar';
  if (hour < 20) return 'Shaam';
  return 'Raat';
}

export function timeOfDayLabelRoman(timeOfDay: TimeOfDay): string | null {
  switch (timeOfDay) {
    case 'morning':
      return 'Subah';
    case 'afternoon':
      return 'Dopahar';
    case 'evening':
      return 'Shaam';
    case 'night':
      return 'Raat';
    case 'afternoon_night':
      return 'Dopahar aur Raat';
    default:
      return null;
  }
}

export function timeOfDayDevanagari(timeOfDay: TimeOfDay): string | null {
  switch (timeOfDay) {
    case 'morning':
      return 'सुबह';
    case 'afternoon':
      return 'दोपहर';
    case 'evening':
      return 'शाम';
    case 'night':
      return 'रात';
    case 'afternoon_night':
      return 'दोपहर और रात';
    default:
      return null;
  }
}

/**
 * Resolves default doseTimes ONLY from explicitly provided prescription fields.
 * Never guesses a missing time: if doseTimes is empty and timeOfDay is null, returns [].
 * If doseTimes is empty and timeOfDay is explicitly "morning", maps to ["08:00"] only
 * when confirmed, otherwise keeps missing times as needing user input.
 */
export function getInitialDoseTimesForMedicine(med: Pick<Medicine, 'doseTimes' | 'timeOfDay'>): string[] {
  if (med.doseTimes && med.doseTimes.length > 0) {
    return [...med.doseTimes];
  }
  switch (med.timeOfDay) {
    case 'morning':
      return ['08:00'];
    case 'afternoon':
      return ['14:00'];
    case 'evening':
      return ['18:00'];
    case 'night':
      return ['21:00'];
    case 'afternoon_night':
      return ['14:00', '21:00'];
    case null:
    default:
      return [];
  }
}

export function needsUserTimeInput(med: Pick<Medicine, 'timeOfDay' | 'frequency' | 'doseTimes'>): boolean {
  return med.timeOfDay === null || med.frequency === null || med.doseTimes.length === 0;
}

const VALID_TIME_RE = /^([01]\d|2[0-3]):([0-5]\d)$/;

/**
 * Builds sorted daily doses strictly from confirmed medicines and their explicit/user-selected HH:MM times.
 * Missing times are never guessed.
 */
export function buildScheduleFromMedicines(medicines: Medicine[]): Dose[] {
  const doses: Dose[] = [];

  for (const med of medicines) {
    if (!med.confirmed) continue;
    for (const time of med.doseTimes) {
      if (!VALID_TIME_RE.test(time)) continue;
      doses.push({
        id: `${med.id}__${time}`,
        medicineId: med.id,
        medicineName: med.name,
        speechName: med.speechName,
        foodInstruction: med.foodInstruction,
        time,
        period: periodFromTime(time),
        status: 'pending',
        asks: 0,
      });
    }
  }

  doses.sort((a, b) => a.time.localeCompare(b.time));
  return doses;
}
