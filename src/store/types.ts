import type { AppMode } from '../config';

export type TimeOfDay = 'morning' | 'afternoon' | 'evening' | 'night' | 'afternoon_night' | null;

export type PeriodRoman = 'Subah' | 'Dopahar' | 'Shaam' | 'Raat';
export type PeriodDevanagari = 'सुबह' | 'दोपहर' | 'शाम' | 'रात';

export interface Medicine {
  id: string;
  name: string;
  speechName: string;
  dosage: string | null;
  timeOfDay: TimeOfDay;
  frequency: string | null;
  foodInstruction: string | null;
  doseTimes: string[]; // "HH:MM"
  sourceText: string;
  confidence?: 'high' | 'low';
  confirmed: boolean;
}

export type DoseStatus = 'pending' | 'asking' | 'taken' | 'unconfirmed';

export interface Dose {
  id: string;
  medicineId: string;
  medicineName: string;
  speechName: string;
  foodInstruction: string | null;
  time: string; // "HH:MM"
  period: PeriodRoman;
  status: DoseStatus;
  asks: number;
  lastAskAt?: number;
  takenAt?: number;
  alertedAt?: number;
}

export interface Profile {
  patientName: string;
  familyName: string;
  relation: string;
  familyMobile: string;
  code: string;
}

export type VoiceSide = 'patient' | 'family';

export type PatientScreen =
  | 'start'
  | 'parchi'
  | 'verify'
  | 'setup'
  | 'code'
  | 'home';

export type TabName = 'dawai' | 'history';

export interface Session {
  phase: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9;
  activeVoice: VoiceSide;
  mode: AppMode;
  connected: boolean;
}

export interface DayHistory {
  dateLabel: string;
  doses: Array<'taken' | 'unconfirmed' | 'pending'>;
}

export interface Prescription {
  id: string;
  label: string;
  status: 'ok' | 'unclear';
  medicines: Array<Omit<Medicine, 'confirmed'>>;
}

export interface AppState {
  session: Session;
  profile: Profile;
  patientScreen: PatientScreen;
  patientTab: TabName;
  familyTab: TabName;
  selectedPrescriptionId: string | null;
  selectedPrescriptionStatus: 'ok' | 'unclear' | null;
  verifyIndex: number;
  medicines: Medicine[];
  doses: Dose[];
  prefilledCode: string;
  familyCallNote: string | null;
  demoClockMs: number;
  historyDays: DayHistory[];
  prescriptionPhotoUrl: string | null;
  unlockedSpeech: boolean;
}
