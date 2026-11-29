import { getAppMode, TIMINGS } from '../config';

export const DEMO_ACCEPT_ANY_CODE = true;

export function isFamilyCodeValid(inputCode: string, expectedCode: string): boolean {
  const clean = inputCode.replace(/\D/g, '');
  if (clean.length !== 6) {
    return false;
  }
  if (DEMO_ACCEPT_ANY_CODE) {
    return true;
  }
  return expectedCode.length === 6 && clean === expectedCode;
}
import { checkSafetyQuestion } from '../core/answer';
import { detectConfirmIntent } from '../core/confirm';
import { DemoClock, getRealDayStartMs } from '../core/demoClock';
import {
  defaultPrescriptionSource,
  PhotoPrescriptionSource,
} from '../core/prescriptionSource';
import {
  getActiveAskingDose,
  getNextPendingDose,
  getUnconfirmedDose,
  markDoseTaken,
  tickReminders,
  timeHHMMToMs,
} from '../core/reminders';
import {
  buildScheduleFromMedicines,
  getInitialDoseTimesForMedicine,
  timeOfDayDevanagari,
} from '../core/schedule';
import { SPEECH_TEXTS, SCREEN_TEXTS } from '../core/texts';
import {
  cancelSpeechSynthesis,
  createHindiRecognizer,
  isSpeechRecognitionSupported,
  isSpeechSynthesisSupported,
  speakHindi,
  unlockSpeechSynthesis,
} from '../voice/speech';
import { VoiceChannel, type SpeechAdapter } from '../voice/voiceChannel';
import {
  clearPersistedState,
  loadPersistedState,
  savePersistedState,
} from './persist';
import type {
  AppState,
  DayHistory,
  Dose,
  Medicine,
  Profile,
  TabName,
  VoiceSide,
} from './types';

function createInitialHistoryDays(): DayHistory[] {
  return [
    { dateLabel: '6 din pehle', doses: ['taken', 'taken', 'taken'] },
    { dateLabel: '5 din pehle', doses: ['taken', 'unconfirmed', 'taken'] },
    { dateLabel: '4 din pehle', doses: ['taken', 'taken', 'taken'] },
    { dateLabel: '3 din pehle', doses: ['taken', 'taken', 'taken'] },
    { dateLabel: 'Parso', doses: ['taken', 'taken', 'unconfirmed'] },
    { dateLabel: 'Kal', doses: ['taken', 'taken', 'taken'] },
    { dateLabel: 'Aaj', doses: [] },
  ];
}

export function createInitialState(mode = getAppMode()): AppState {
  return {
    session: {
      phase: 1,
      activeVoice: 'patient',
      mode,
      connected: false,
    },
    profile: {
      patientName: 'Ramesh ji',
      familyName: 'Sunita',
      relation: 'Beti',
      familyMobile: '',
      code: '',
    },
    patientScreen: 'start',
    patientTab: 'dawai',
    familyTab: 'dawai',
    selectedPrescriptionId: null,
    selectedPrescriptionStatus: null,
    verifyIndex: 0,
    medicines: [],
    doses: [],
    prefilledCode: '',
    familyCallNote: null,
    demoClockMs: 7 * 3_600_000 + 59 * 60_000,
    historyDays: createInitialHistoryDays(),
    prescriptionPhotoUrl: null,
    unlockedSpeech: false,
  };
}

function generateSixDigitCode(): string {
  return String(Math.floor(100000 + Math.random() * 900000));
}

function syncTodayHistory(historyDays: DayHistory[], doses: Dose[]): DayHistory[] {
  const todayDoses = doses.map((d) =>
    d.status === 'taken'
      ? 'taken'
      : d.status === 'unconfirmed'
        ? 'unconfirmed'
        : 'pending'
  );
  return historyDays.map((day, idx) =>
    idx === historyDays.length - 1 ? { ...day, doses: todayDoses } : day
  );
}

const browserSpeechAdapter: SpeechAdapter = {
  speak: (text, onEnd) => {
    speakHindi(text, { onEnd, onError: onEnd });
  },
  cancelSpeak: () => {
    cancelSpeechSynthesis();
  },
  listen: (_durationMs, onResult, onError, onEnd) => {
    const rec = createHindiRecognizer({ onResult, onError, onEnd });
    if (!rec) {
      return () => {};
    }
    return () => {
      rec.abort();
    };
  },
};

export interface StoreUIState {
  state: AppState;
  listeningSide: VoiceSide | null;
  voiceBanner: string | null;
  lastTranscript: string | null;
}

class DawaiStore {
  private state: AppState;
  private listeners = new Set<() => void>();
  private readonly voiceChannel: VoiceChannel;
  private readonly demoClock: DemoClock;
  private tickTimer: ReturnType<typeof setInterval> | null = null;
  private jumpTimer: ReturnType<typeof setTimeout> | null = null;
  private lastTickRealMs = Date.now();
  private voiceBanner: string | null = null;
  private lastTranscript: string | null = null;
  private unclearRepeated = false;
  private snapshot: StoreUIState;

  constructor(
    adapter: SpeechAdapter = browserSpeechAdapter,
    persist = true
  ) {
    const base = createInitialState();
    const persisted = persist ? loadPersistedState() : null;
    if (persisted && persisted.session) {
      this.state = {
        ...base,
        ...persisted,
        session: {
          ...base.session,
          ...persisted.session,
          mode: base.session.mode,
        },
        profile: {
          ...base.profile,
          ...(persisted.profile ?? {}),
        },
        prescriptionPhotoUrl: null,
      };
    } else {
      this.state = base;
    }

    this.demoClock = new DemoClock(this.state.demoClockMs);
    this.voiceChannel = new VoiceChannel(adapter, this.state.session.activeVoice);
    this.voiceChannel.subscribe(() => {
      this.emit();
    });

    if (typeof window !== 'undefined') {
      if (!isSpeechSynthesisSupported() || !isSpeechRecognitionSupported()) {
        this.voiceBanner = SCREEN_TEXTS.voiceUnsupportedBanner;
      }
      this.ensureTickerRunning();
    }

    this.snapshot = {
      state: this.state,
      listeningSide: this.voiceChannel.getListeningSide(),
      voiceBanner: this.voiceBanner,
      lastTranscript: this.lastTranscript,
    };
  }

  subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }

  private emit(): void {
    this.snapshot = {
      state: this.state,
      listeningSide: this.voiceChannel.getListeningSide(),
      voiceBanner: this.voiceBanner,
      lastTranscript: this.lastTranscript,
    };
    this.listeners.forEach((fn) => fn());
  }

  getSnapshot(): StoreUIState {
    return this.snapshot;
  }

  getState(): AppState {
    return this.state;
  }

  getVoiceChannel(): VoiceChannel {
    return this.voiceChannel;
  }

  private setState(updater: (prev: AppState) => AppState, persist = true): void {
    const next = updater(this.state);
    this.state = {
      ...next,
      historyDays: syncTodayHistory(next.historyDays, next.doses),
    };
    if (persist) {
      savePersistedState(this.state);
    }
    this.emit();
  }

  private clearTimers(): void {
    if (this.jumpTimer !== null) {
      clearTimeout(this.jumpTimer);
      this.jumpTimer = null;
    }
    if (this.tickTimer !== null) {
      clearInterval(this.tickTimer);
      this.tickTimer = null;
    }
  }

  private ensureTickerRunning(): void {
    if (this.tickTimer !== null) return;
    if (typeof window === 'undefined') return;
    this.lastTickRealMs = Date.now();
    this.tickTimer = setInterval(() => {
      this.onTick();
    }, 250);
  }

  private onTick(): void {
    if (
      !this.state.session.connected ||
      this.state.patientScreen !== 'home' ||
      this.state.doses.length === 0
    ) {
      this.lastTickRealMs = Date.now();
      return;
    }

    const nowReal = Date.now();
    const delta = Math.min(1000, Math.max(0, nowReal - this.lastTickRealMs));
    this.lastTickRealMs = nowReal;

    const mode = this.state.session.mode;
    const timings = TIMINGS[mode];
    let nowMs: number;
    let dayStartMs = 0;

    if (mode === 'demo') {
      const nextPending = getNextPendingDose(this.state.doses);
      // Pause virtual clock advancement while waiting for a scheduled 5s post-resolution jump
      if (this.jumpTimer === null) {
        nowMs = this.demoClock.advance(delta, nextPending?.time);
      } else {
        nowMs = this.demoClock.now();
      }
    } else {
      dayStartMs = getRealDayStartMs();
      nowMs = nowReal;
    }

    const { doses: updatedDoses, events } = tickReminders(this.state.doses, nowMs, {
      dayStartMs,
      askGapMs: timings.askGapMs,
      maxAsks: timings.maxAsks,
    });

    if (events.length > 0 || (mode === 'demo' && nowMs !== this.state.demoClockMs)) {
      this.setState((prev) => ({
        ...prev,
        doses: updatedDoses,
        demoClockMs: mode === 'demo' ? nowMs : prev.demoClockMs,
      }));
    }

    for (const ev of events) {
      if (ev.type === 'ask') {
        const dose = updatedDoses.find((d) => d.id === ev.doseId);
        if (dose) {
          this.handleAskEvent(dose, ev.askNumber);
        }
      } else if (ev.type === 'unconfirmed') {
        const dose = updatedDoses.find((d) => d.id === ev.doseId);
        if (dose) {
          this.handleUnconfirmedEvent(dose);
        }
      }
    }
  }

  private handleAskEvent(dose: Dose, askNumber: number): void {
    this.unclearRepeated = false;
    const { patientName } = this.state.profile;
    let text = '';
    if (askNumber === 1) {
      text = SPEECH_TEXTS.ask1(patientName, dose.period, dose.time, dose.speechName);
    } else if (askNumber === 2) {
      text = SPEECH_TEXTS.ask2(patientName);
    } else {
      text = SPEECH_TEXTS.ask3(dose.speechName);
    }

    const active = this.state.session.activeVoice;
    if (active === 'patient') {
      const started = this.voiceChannel.speak('patient', text, () => {
        // Open patient mic for 8 seconds after each ask is spoken (only if still active)
        this.openPatientMicForReminder();
      });
      if (!started) {
        this.openPatientMicForReminder();
      }
    }
  }

  private handleUnconfirmedEvent(dose: Dose): void {
    // Switch activeVoice to "family" first, then speak the alert
    this.setActiveVoice('family');
    this.setState((prev) => ({
      ...prev,
      session: {
        ...prev.session,
        phase: 7,
      },
    }));

    const { familyName, patientName } = this.state.profile;
    const alertSpeech = SPEECH_TEXTS.familyAlert(familyName, patientName, dose.period);
    this.voiceChannel.speak('family', alertSpeech);
  }

  private openPatientMicForReminder(): void {
    if (this.state.session.activeVoice !== 'patient') return;
    if (!isSpeechRecognitionSupported()) return;
    this.startListening('patient');
  }

  setActiveVoice(side: VoiceSide): void {
    this.voiceChannel.setActiveVoice(side);
    this.setState((prev) => ({
      ...prev,
      session: {
        ...prev.session,
        activeVoice: side,
      },
    }));
  }

  setPatientTab(tab: TabName): void {
    this.setState((prev) => ({
      ...prev,
      patientTab: tab,
    }));
  }

  setFamilyTab(tab: TabName): void {
    this.setState((prev) => ({
      ...prev,
      familyTab: tab,
    }));
  }

  startOnboarding(): void {
    const unlocked = unlockSpeechSynthesis();
    this.setState((prev) => ({
      ...prev,
      unlockedSpeech: unlocked || prev.unlockedSpeech,
      patientScreen: 'parchi',
      session: {
        ...prev.session,
        phase: 2,
      },
    }));

    this.voiceChannel.speak('patient', SPEECH_TEXTS.welcome);
  }

  selectPrescription(id: string): void {
    const prescription = defaultPrescriptionSource.load(id);
    const medicines: Medicine[] = prescription.medicines.map((m) => ({
      ...m,
      doseTimes: getInitialDoseTimesForMedicine(m),
      confirmed: false,
    }));

    this.setState((prev) => ({
      ...prev,
      selectedPrescriptionId: prescription.id,
      selectedPrescriptionStatus: prescription.status,
      medicines,
      verifyIndex: 0,
      patientScreen: 'verify',
      session: {
        ...prev.session,
        phase: 3,
      },
    }));

    if (prescription.status === 'ok' && medicines.length > 0) {
      this.speakVerifyPrompt(medicines[0]);
    }
  }

  selectPhotoPrescription(pickedIds: string[], photoUrl: string): void {
    const source = new PhotoPrescriptionSource(pickedIds);
    const prescription = source.load('photo');
    const medicines: Medicine[] = prescription.medicines.map((m) => ({
      ...m,
      doseTimes: getInitialDoseTimesForMedicine(m),
      confirmed: false,
    }));

    this.setState((prev) => ({
      ...prev,
      selectedPrescriptionId: 'photo',
      selectedPrescriptionStatus: 'ok',
      prescriptionPhotoUrl: photoUrl,
      medicines,
      verifyIndex: 0,
      patientScreen: 'verify',
      session: {
        ...prev.session,
        phase: 3,
      },
    }));

    if (medicines.length > 0) {
      this.speakVerifyPrompt(medicines[0]);
    }
  }

  backToParchi(): void {
    this.voiceChannel.cancelAll();
    this.setState((prev) => ({
      ...prev,
      patientScreen: 'parchi',
      selectedPrescriptionId: null,
      selectedPrescriptionStatus: null,
      medicines: [],
      verifyIndex: 0,
    }));
  }

  speakCurrentVerifyPrompt(): void {
    const med = this.state.medicines[this.state.verifyIndex];
    if (med) {
      this.speakVerifyPrompt(med);
    }
  }

  private speakVerifyPrompt(med: Medicine): void {
    this.unclearRepeated = false;
    const periodDev = timeOfDayDevanagari(med.timeOfDay);
    const hasAfterFood = Boolean(
      med.foodInstruction && med.foodInstruction.toLowerCase().includes('khaane')
    );
    const text = SPEECH_TEXTS.verify(med.speechName, periodDev, hasAfterFood);
    this.voiceChannel.speak('patient', text, () => {
      if (this.state.patientScreen === 'verify' && isSpeechRecognitionSupported()) {
        this.startListening('patient');
      }
    });
  }

  confirmCurrentMedicine(confirmed: boolean): void {
    this.voiceChannel.cancelAll();
    const idx = this.state.verifyIndex;
    const updated = this.state.medicines.map((m, i) =>
      i === idx ? { ...m, confirmed } : m
    );
    const nextIdx = idx + 1;

    if (nextIdx < updated.length) {
      this.setState((prev) => ({
        ...prev,
        medicines: updated,
        verifyIndex: nextIdx,
      }));
      this.speakVerifyPrompt(updated[nextIdx]);
      return;
    }

    const anyConfirmed = updated.some((m) => m.confirmed);
    if (!anyConfirmed) {
      this.setState((prev) => ({
        ...prev,
        medicines: updated,
        patientScreen: 'parchi',
        verifyIndex: 0,
      }));
      return;
    }

    this.setState((prev) => ({
      ...prev,
      medicines: updated,
      patientScreen: 'setup',
    }));
  }

  updateMedicineDoseTimes(medicineId: string, doseTimes: string[]): void {
    this.setState((prev) => ({
      ...prev,
      medicines: prev.medicines.map((m) =>
        m.id === medicineId ? { ...m, doseTimes } : m
      ),
    }));
  }

  saveSetup(profileUpdates: Partial<Profile>): void {
    const code = this.state.profile.code || generateSixDigitCode();
    const nextProfile: Profile = {
      ...this.state.profile,
      ...profileUpdates,
      patientName: (profileUpdates.patientName ?? this.state.profile.patientName).trim() || 'Ramesh ji',
      familyName: (profileUpdates.familyName ?? this.state.profile.familyName).trim() || 'Sunita',
      relation: (profileUpdates.relation ?? this.state.profile.relation).trim() || 'Beti',
      familyMobile: (profileUpdates.familyMobile ?? this.state.profile.familyMobile).trim(),
      code,
    };

    const doses = buildScheduleFromMedicines(this.state.medicines);

    this.setState((prev) => ({
      ...prev,
      profile: nextProfile,
      doses,
      prefilledCode: code,
      patientScreen: 'code',
      session: {
        ...prev.session,
        phase: 4,
      },
    }));
  }

  connectFamily(inputCode: string): boolean {
    if (!isFamilyCodeValid(inputCode, this.state.profile.code)) {
      return false;
    }

    const firstDose = this.state.doses[0];
    if (this.state.session.mode === 'demo') {
      if (firstDose) {
        this.demoClock.jumpJustBefore(firstDose.time);
      } else {
        this.demoClock.setTimeMs(7 * 3_600_000 + 59 * 60_000);
      }
    }

    this.lastTickRealMs = Date.now();
    this.ensureTickerRunning();

    this.setState((prev) => ({
      ...prev,
      demoClockMs: this.demoClock.now(),
      session: {
        ...prev.session,
        connected: true,
        phase: 5,
      },
    }));

    return true;
  }

  goToPatientHome(): void {
    this.setState((prev) => ({
      ...prev,
      patientScreen: 'home',
    }));
  }

  markTaken(doseId?: string, fromVoice = false): void {
    const targetDose =
      (doseId ? this.state.doses.find((d) => d.id === doseId) : undefined) ??
      getActiveAskingDose(this.state.doses) ??
      getUnconfirmedDose(this.state.doses) ??
      getNextPendingDose(this.state.doses);

    if (!targetDose) return;

    const nowMs =
      this.state.session.mode === 'demo' ? this.demoClock.now() : Date.now();
    const updatedDoses = markDoseTaken(this.state.doses, targetDose.id, nowMs);

    // Determine next phase
    const nextPending = getNextPendingDose(updatedDoses);
    const hasUnconfirmed = Boolean(getUnconfirmedDose(updatedDoses));
    let nextPhase = this.state.session.phase;
    if (targetDose.time === '08:00') {
      nextPhase = 6;
    } else if (targetDose.time === '14:00' || hasUnconfirmed === false) {
      nextPhase = nextPending ? 8 : 9;
    }
    if (!nextPending) {
      nextPhase = 9;
    }

    this.setState((prev) => ({
      ...prev,
      doses: updatedDoses,
      session: {
        ...prev.session,
        phase: nextPhase,
      },
    }));

    if (fromVoice || this.state.session.activeVoice === 'patient') {
      this.voiceChannel.speak('patient', SPEECH_TEXTS.taken);
    }

    // In demo mode, 5 seconds after a dose is resolved, jump to 1 minute before the next pending dose
    if (this.state.session.mode === 'demo' && nextPending) {
      if (this.jumpTimer !== null) {
        clearTimeout(this.jumpTimer);
      }
      const nextTime = nextPending.time;
      this.jumpTimer = setTimeout(() => {
        this.jumpTimer = null;
        this.demoClock.jumpJustBefore(nextTime);
        this.lastTickRealMs = Date.now();
        this.setState((prev) => ({
          ...prev,
          demoClockMs: this.demoClock.now(),
          session: {
            ...prev.session,
            phase:
              prev.doses.findIndex((d) => d.id === nextPending.id) >= 2 ? 9 : 7,
          },
        }));
      }, TIMINGS.demo.resolveToNextMs);
    }
  }

  /**
   * SHOULD (9.4): Family taps "Maine baat kar li" inside the alert banner.
   */
  recordFamilyTalked(): void {
    const { familyName } = this.state.profile;
    this.setState((prev) => ({
      ...prev,
      familyCallNote: `${familyName} ne baat kar li hai`,
    }));

    if (this.state.session.activeVoice === 'patient') {
      this.voiceChannel.speak(
        'patient',
        SPEECH_TEXTS.familyCalledPatient(familyName)
      );
    }
  }

  updateProfile(updates: Partial<Profile>): void {
    this.setState((prev) => ({
      ...prev,
      profile: {
        ...prev.profile,
        ...updates,
      },
    }));
  }

  startListening(side: VoiceSide): void {
    if (this.state.session.activeVoice !== side) {
      return;
    }
    if (!isSpeechRecognitionSupported()) {
      this.voiceBanner = SCREEN_TEXTS.voiceUnsupportedBanner;
      this.emit();
      return;
    }

    const durationMs = TIMINGS[this.state.session.mode].listenWindowMs;
    this.voiceChannel.listen(
      side,
      durationMs,
      (transcript) => {
        this.lastTranscript = transcript;
        this.handleVoiceTranscript(side, transcript);
        this.emit();
      },
      (errorCode) => {
        if (errorCode === 'not-allowed' || errorCode === 'service-not-allowed') {
          this.voiceBanner = SCREEN_TEXTS.micDeniedBanner;
        } else if (errorCode === 'not-supported') {
          this.voiceBanner = SCREEN_TEXTS.voiceUnsupportedBanner;
        }
        this.emit();
      }
    );
  }

  handleVoiceTranscript(side: VoiceSide, transcript: string): void {
    const safety = checkSafetyQuestion(transcript);
    if (safety.refused && safety.speechText) {
      this.voiceChannel.speak(side, safety.speechText);
      return;
    }

    if (side === 'family') {
      const unconfirmed = getUnconfirmedDose(this.state.doses);
      const text = unconfirmed
        ? SPEECH_TEXTS.familyAlert(
            this.state.profile.familyName,
            this.state.profile.patientName,
            unconfirmed.period
          )
        : 'सब ठीक है।';
      this.voiceChannel.speak('family', text);
      return;
    }

    const intent = detectConfirmIntent(transcript);

    if (this.state.patientScreen === 'verify') {
      if (intent === 'yes') {
        this.confirmCurrentMedicine(true);
      } else if (intent === 'no') {
        this.confirmCurrentMedicine(false);
      } else {
        this.handleUnclearVoice('patient');
      }
      return;
    }

    if (this.state.patientScreen === 'home') {
      if (intent === 'yes') {
        this.markTaken(undefined, true);
      } else if (intent === 'unclear') {
        this.handleUnclearVoice('patient');
      }
    }
  }

  private handleUnclearVoice(side: VoiceSide): void {
    if (!this.unclearRepeated) {
      this.unclearRepeated = true;
      this.voiceChannel.speak(side, SPEECH_TEXTS.unclearSpeech, () => {
        if (isSpeechRecognitionSupported()) {
          this.startListening(side);
        }
      });
    } else {
      this.unclearRepeated = false;
    }
  }

  dismissVoiceBanner(): void {
    this.voiceBanner = null;
    this.emit();
  }

  reset(): void {
    this.clearTimers();
    this.voiceChannel.cancelAll();
    this.voiceChannel.setActiveVoice('patient');
    clearPersistedState();
    this.voiceBanner =
      !isSpeechSynthesisSupported() || !isSpeechRecognitionSupported()
        ? SCREEN_TEXTS.voiceUnsupportedBanner
        : null;
    this.lastTranscript = null;
    this.unclearRepeated = false;
    this.demoClock.setTimeMs(timeHHMMToMs('07:59', 0));
    this.state = createInitialState(this.state.session.mode);
    this.ensureTickerRunning();
    this.emit();
  }

  destroy(): void {
    this.clearTimers();
    this.voiceChannel.cancelAll();
  }
}

export const dawaiStore = new DawaiStore();
export { DawaiStore };
