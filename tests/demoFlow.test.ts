import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { SPEECH_TEXTS } from '../src/core/texts';
import { DawaiStore } from '../src/store/store';
import type { SpeechAdapter } from '../src/voice/voiceChannel';

function createRecordingAdapter() {
  const spoken: Array<{ text: string }> = [];
  const cancelSpeak = vi.fn();

  const adapter: SpeechAdapter = {
    speak: (text, onEnd) => {
      spoken.push({ text });
      onEnd?.();
    },
    cancelSpeak,
    listen: () => () => {},
  };

  return { adapter, spoken, cancelSpeak };
}

describe('9-phase demo flow end-to-end', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T00:00:00.000Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('runs phases 1 through 9 including 3 asks, family alert auto-switch, late take, dose 3, history, and reset', () => {
    const { adapter, spoken } = createRecordingAdapter();
    const store = new DawaiStore(adapter, false);

    // Phase 1: Start empty
    expect(store.getState().patientScreen).toBe('start');
    expect(store.getState().session.connected).toBe(false);

    // Phase 2: Shuru karein -> Parchi + welcome speech
    store.startOnboarding();
    expect(store.getState().patientScreen).toBe('parchi');
    expect(spoken.some((s) => s.text === SPEECH_TEXTS.welcome)).toBe(true);

    // Phase 3: Pick Parchi 1 and confirm all 3 medicines
    store.selectPrescription('clear');
    expect(store.getState().patientScreen).toBe('verify');
    store.confirmCurrentMedicine(true); // Telmisartan 40 mg
    store.confirmCurrentMedicine(true); // Metformin 500 mg
    store.confirmCurrentMedicine(true); // Vitamin D3
    expect(store.getState().patientScreen).toBe('setup');

    // Phase 4: Save setup -> 6-digit code generated & prefilled for family
    store.saveSetup({
      patientName: 'Ramesh ji',
      familyName: 'Sunita',
      relation: 'Beti',
      familyMobile: '',
    });
    const code = store.getState().profile.code;
    expect(code).toHaveLength(6);
    expect(store.getState().prefilledCode).toBe(code);
    expect(store.getState().patientScreen).toBe('code');

    // Phase 5: Family connects -> patient stays on code until patient taps Dawai screen dekhein
    expect(store.connectFamily(code)).toBe(true);
    expect(store.getState().session.connected).toBe(true);
    expect(store.getState().patientScreen).toBe('code');
    store.goToPatientHome();
    expect(store.getState().patientScreen).toBe('home');
    expect(store.getState().doses).toHaveLength(3);

    // Phase 6: Advance ~2.5s so 07:59 reaches 08:00 -> Telmisartan ask 1
    vi.advanceTimersByTime(2500);
    const dose1 = store.getState().doses[0];
    expect(dose1.medicineName).toBe('Telmisartan 40 mg');
    expect(dose1.status).toBe('asking');
    expect(dose1.asks).toBe(1);

    // Patient marks dose 1 taken ("Le li")
    store.markTaken(dose1.id, true);
    expect(store.getState().doses[0].status).toBe('taken');
    expect(spoken.some((s) => s.text === SPEECH_TEXTS.taken)).toBe(true);

    // Phase 7: 5s after dose 1 resolved -> jump to 13:59, +2.5s -> 14:00 Metformin ask 1
    vi.advanceTimersByTime(5000);
    vi.advanceTimersByTime(2500);
    expect(store.getState().doses[1].status).toBe('asking');
    expect(store.getState().doses[1].asks).toBe(1);

    // Ask 2 at +15s, Ask 3 at +30s, Unconfirmed at +45s
    vi.advanceTimersByTime(15_000);
    expect(store.getState().doses[1].asks).toBe(2);
    vi.advanceTimersByTime(15_000);
    expect(store.getState().doses[1].asks).toBe(3);
    vi.advanceTimersByTime(15_000);

    expect(store.getState().doses[1].status).toBe('unconfirmed');
    expect(store.getState().session.activeVoice).toBe('family');
    expect(
      spoken.some((s) => s.text.includes('अभी तक कन्फर्म नहीं की है'))
    ).toBe(true);

    // SHOULD: family taps "Maine baat kar li"
    store.recordFamilyTalked();
    expect(store.getState().familyCallNote).toBe('Sunita ne baat kar li hai');

    // Phase 8: Patient taps "Le li" even after alert -> chip green, alert clears
    store.markTaken(store.getState().doses[1].id);
    expect(store.getState().doses[1].status).toBe('taken');

    // Phase 9: 5s after dose 2 resolved -> jump to 20:59, +2.5s -> 21:00 dose 3
    vi.advanceTimersByTime(5000);
    vi.advanceTimersByTime(2500);
    expect(store.getState().doses[2].status).toBe('asking');
    store.markTaken(store.getState().doses[2].id);
    expect(store.getState().doses.every((d) => d.status === 'taken')).toBe(true);

    // History today reflects 3 taken doses
    const today = store.getState().historyDays[6];
    expect(today.doses).toEqual(['taken', 'taken', 'taken']);

    // Reset clears back to Phase 1
    store.reset();
    expect(store.getState().patientScreen).toBe('start');
    expect(store.getState().session.connected).toBe(false);
    expect(store.getState().doses).toEqual([]);
    store.destroy();
  });

  it('creates no reminders for unclear prescriptions', () => {
    const { adapter } = createRecordingAdapter();
    const store = new DawaiStore(adapter, false);

    store.startOnboarding();
    store.selectPrescription('unclear');
    expect(store.getState().selectedPrescriptionStatus).toBe('unclear');
    expect(store.getState().doses).toEqual([]);
    store.destroy();
  });
});
