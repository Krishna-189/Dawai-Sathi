import clearJson from '../../data/prescriptions/clear.json';
import missingTimeJson from '../../data/prescriptions/missing_time.json';
import unclearJson from '../../data/prescriptions/unclear.json';
import type { Medicine, Prescription } from '../store/types';

export interface PrescriptionSource {
  list(): Prescription[];
  load(id: string): Prescription;
}

const DEMO_PRESCRIPTIONS: Prescription[] = [
  clearJson as Prescription,
  missingTimeJson as Prescription,
  unclearJson as Prescription,
];

export class DemoPrescriptionSource implements PrescriptionSource {
  list(): Prescription[] {
    return DEMO_PRESCRIPTIONS;
  }

  load(id: string): Prescription {
    const found = DEMO_PRESCRIPTIONS.find((p) => p.id === id);
    if (!found) {
      throw new Error(`Unknown prescription id: ${id}`);
    }
    return found;
  }
}

/**
 * STRETCH (9.5): Drop-in PrescriptionSource for photo-assisted selection (no OCR, no API key).
 * Keeps the photo in browser memory only and lets the user pick medicine names from a list.
 */
export const STRETCH_MEDICINE_CATALOG: Array<Omit<Medicine, 'confirmed'>> = [
  ...(clearJson as Prescription).medicines,
  ...(missingTimeJson as Prescription).medicines.filter(
    (m) => !(clearJson as Prescription).medicines.some((c) => c.id === m.id)
  ),
];

export class PhotoPrescriptionSource implements PrescriptionSource {
  private readonly pickedIds: string[];

  constructor(pickedIds: string[]) {
    this.pickedIds = pickedIds;
  }

  list(): Prescription[] {
    return [this.load('photo')];
  }

  load(_id: string): Prescription {
    const medicines = STRETCH_MEDICINE_CATALOG.filter((m) =>
      this.pickedIds.includes(m.id)
    );
    return {
      id: 'photo',
      label: 'Photo parchi',
      status: 'ok',
      medicines,
    };
  }
}

export const defaultPrescriptionSource: PrescriptionSource = new DemoPrescriptionSource();
