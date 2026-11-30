import { useEffect, useRef, useState } from 'react';
import { formatVirtualTime12h } from '../core/demoClock';
import {
  defaultPrescriptionSource,
  STRETCH_MEDICINE_CATALOG,
} from '../core/prescriptionSource';
import {
  getActiveAskingDose,
  getNextPendingDose,
  getUnconfirmedDose,
} from '../core/reminders';
import { needsUserTimeInput, timeOfDayLabelRoman } from '../core/schedule';
import { formatTime12h, SCREEN_TEXTS } from '../core/texts';
import type { AppState, Profile } from '../store/types';
import { Card } from './Card';
import { Chip } from './Chip';
import { DoseList } from './DoseList';
import { HistoryView } from './HistoryView';
import {
  AlertCircle,
  Camera,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  FileText,
  Pill,
  Volume2,
  X,
} from './Icons';

const HOURS_12 = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
const MINUTES_STEP_5 = ['00', '05', '10', '15', '20', '25', '30', '35', '40', '45', '50', '55'];

function parse24hTo12h(value: string): { hour: string; minute: string; ampm: 'AM' | 'PM' | '' } {
  if (!value || !value.includes(':')) {
    return { hour: '', minute: '', ampm: '' };
  }
  const [hStr, mStr] = value.split(':');
  const h24 = Number.parseInt(hStr, 10);
  const m = Number.parseInt(mStr, 10);
  if (Number.isNaN(h24) || Number.isNaN(m)) {
    return { hour: '', minute: '', ampm: '' };
  }
  const ampm: 'AM' | 'PM' = h24 >= 12 ? 'PM' : 'AM';
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  const snappedMin = String(Math.floor(m / 5) * 5).padStart(2, '0');
  return { hour: String(h12), minute: snappedMin, ampm };
}

function to24hString(hour: string, minute: string, ampm: 'AM' | 'PM' | ''): string {
  if (!hour || !minute || !ampm) return '';
  let h = Number.parseInt(hour, 10);
  if (ampm === 'AM') {
    if (h === 12) h = 0;
  } else if (h !== 12) {
    h += 12;
  }
  return `${String(h).padStart(2, '0')}:${minute}`;
}

interface TimePicker12hProps {
  value: string;
  ariaLabel: string;
  onChange: (nextHHMM: string) => void;
}

function TimePicker12h({ value, ariaLabel, onChange }: TimePicker12hProps) {
  const parsed = parse24hTo12h(value);
  const [hour, setHour] = useState(parsed.hour);
  const [minute, setMinute] = useState(parsed.minute);
  const [ampm, setAmpm] = useState<'AM' | 'PM' | ''>(parsed.ampm);

  useEffect(() => {
    const next = parse24hTo12h(value);
    setHour(next.hour);
    setMinute(next.minute);
    setAmpm(next.ampm);
  }, [value]);

  function handlePartChange(
    nextHour: string,
    nextMinute: string,
    nextAmpm: 'AM' | 'PM' | ''
  ) {
    setHour(nextHour);
    setMinute(nextMinute);
    setAmpm(nextAmpm);
    const formatted = to24hString(nextHour, nextMinute, nextAmpm);
    if (formatted) {
      onChange(formatted);
    }
  }

  return (
    <div className="flex items-center gap-1.5 flex-1 min-w-0" aria-label={ariaLabel}>
      <select
        aria-label={`${ariaLabel} hour`}
        value={hour}
        onChange={(e) => handlePartChange(e.target.value, minute, ampm)}
        className="flex-1 min-w-0 rounded-2xl border border-ink/15 bg-screen px-1.5 py-2.5 text-[15px] font-semibold text-ink"
      >
        <option value="">Hr</option>
        {HOURS_12.map((h) => (
          <option key={h} value={String(h)}>
            {h}
          </option>
        ))}
      </select>
      <select
        aria-label={`${ariaLabel} minute`}
        value={minute}
        onChange={(e) => handlePartChange(hour, e.target.value, ampm)}
        className="flex-1 min-w-0 rounded-2xl border border-ink/15 bg-screen px-1.5 py-2.5 text-[15px] font-semibold text-ink"
      >
        <option value="">Min</option>
        {MINUTES_STEP_5.map((m) => (
          <option key={m} value={m}>
            {m}
          </option>
        ))}
      </select>
      <select
        aria-label={`${ariaLabel} AM/PM`}
        value={ampm}
        onChange={(e) =>
          handlePartChange(hour, minute, e.target.value as 'AM' | 'PM' | '')
        }
        className="flex-[1.3] min-w-0 rounded-2xl border border-ink/15 bg-screen px-1.5 py-2.5 text-[15px] font-semibold text-ink"
      >
        <option value="">AM/PM</option>
        <option value="AM">AM</option>
        <option value="PM">PM</option>
      </select>
    </div>
  );
}

interface PatientScreensProps {
  state: AppState;
  voiceBanner: string | null;
  onDismissVoiceBanner: () => void;
  onStart: () => void;
  onSelectPrescription: (id: string) => void;
  onSelectPhotoPrescription: (pickedIds: string[], photoUrl: string) => void;
  onBackToParchi: () => void;
  onConfirmMedicine: (confirmed: boolean) => void;
  onReplayVerify: () => void;
  onUpdateDoseTimes: (medicineId: string, doseTimes: string[]) => void;
  onSaveSetup: (profile: Partial<Profile>) => void;
  onGoToHome: () => void;
  onMarkTaken: (doseId?: string) => void;
}

export function PatientScreens({
  state,
  voiceBanner,
  onDismissVoiceBanner,
  onStart,
  onSelectPrescription,
  onSelectPhotoPrescription,
  onBackToParchi,
  onConfirmMedicine,
  onReplayVerify,
  onUpdateDoseTimes,
  onSaveSetup,
  onGoToHome,
  onMarkTaken,
}: PatientScreensProps) {
  const [patientName, setPatientName] = useState(state.profile.patientName);
  const [familyName, setFamilyName] = useState(state.profile.familyName);
  const [relation, setRelation] = useState(state.profile.relation);
  const [familyMobile, setFamilyMobile] = useState(state.profile.familyMobile);
  const [copiedCode, setCopiedCode] = useState(false);

  // STRETCH (9.5): in-memory prescription photo picker (no OCR, no key)
  const [photoPreviewUrl, setPhotoPreviewUrl] = useState<string | null>(null);
  const [pickedMedIds, setPickedMedIds] = useState<string[]>([]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    setPatientName(state.profile.patientName);
    setFamilyName(state.profile.familyName);
    setRelation(state.profile.relation);
    setFamilyMobile(state.profile.familyMobile);
  }, [state.profile]);

  useEffect(() => {
    return () => {
      if (photoPreviewUrl) {
        URL.revokeObjectURL(photoPreviewUrl);
      }
    };
  }, [photoPreviewUrl]);

  function handlePhotoFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (photoPreviewUrl) {
      URL.revokeObjectURL(photoPreviewUrl);
    }
    const url = URL.createObjectURL(file);
    setPhotoPreviewUrl(url);
    setPickedMedIds([]);
  }

  function togglePickedMed(id: string) {
    setPickedMedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }

  function handleConfirmPhotoSelection() {
    if (!photoPreviewUrl || pickedMedIds.length === 0) return;
    onSelectPhotoPrescription(pickedMedIds, photoPreviewUrl);
  }

  const photoModal = photoPreviewUrl ? (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h2 className="text-[20px] font-bold text-ink">Photo se dawai chuniye</h2>
        <button
          type="button"
          onClick={() => {
            URL.revokeObjectURL(photoPreviewUrl);
            setPhotoPreviewUrl(null);
            setPickedMedIds([]);
          }}
          className="w-10 h-10 rounded-full bg-chip-grey flex items-center justify-center"
          aria-label="Photo band karein"
        >
          <X className="w-5 h-5" />
        </button>
      </div>

      <img
        src={photoPreviewUrl}
        alt="Chuni gayi parchi"
        className="w-full max-h-40 object-contain rounded-2xl border border-ink/10 bg-white"
      />

      <div className="text-base font-semibold text-ink-muted">
        Parchi par likhi dawai chuniye:
      </div>
      <div className="space-y-2">
        {STRETCH_MEDICINE_CATALOG.map((med) => {
          const checked = pickedMedIds.includes(med.id);
          return (
            <button
              key={med.id}
              type="button"
              onClick={() => togglePickedMed(med.id)}
              className={`w-full min-h-[64px] rounded-card px-4 py-3 flex items-center justify-between border text-left transition-colors ${
                checked
                  ? 'bg-teal text-white border-teal'
                  : 'bg-white text-ink border-ink/10'
              }`}
            >
              <div>
                <div className="text-[20px] font-bold">{med.name}</div>
                <div
                  className={`text-sm ${
                    checked ? 'text-white/80' : 'text-ink-muted'
                  }`}
                >
                  {med.foodInstruction ?? 'Doctor ke mutabik'}
                </div>
              </div>
              {checked ? <Check className="w-6 h-6 shrink-0" /> : null}
            </button>
          );
        })}
      </div>

      <button
        type="button"
        disabled={pickedMedIds.length === 0}
        onClick={handleConfirmPhotoSelection}
        className="w-full min-h-[64px] rounded-full bg-marigold text-ink text-[20px] font-bold disabled:opacity-45"
      >
        Aage badhein ({pickedMedIds.length})
      </button>
    </div>
  ) : null;

  // 1. START SCREEN
  if (state.patientScreen === 'start') {
    return (
      <div className="flex-1 flex flex-col items-center justify-center text-center py-6 gap-6">
        <div className="w-24 h-24 rounded-full bg-teal/10 flex items-center justify-center text-teal">
          <Pill className="w-12 h-12" />
        </div>
        <div className="space-y-2">
          <h1 className="text-3xl font-bold text-ink">Dawai Saathi</h1>
          <p className="text-[20px] text-ink-muted leading-snug">
            Awaaz se dawai ka samay yaad rakhein
          </p>
        </div>
        <button
          type="button"
          onClick={onStart}
          className="w-full min-h-[64px] rounded-full bg-teal text-white text-[22px] font-bold shadow-md hover:bg-teal-dark active:scale-[0.99] transition-all"
        >
          {SCREEN_TEXTS.startButton}
        </button>
      </div>
    );
  }

  // 2. PARCHI SELECTION
  if (state.patientScreen === 'parchi') {
    if (photoModal) {
      return photoModal;
    }

    const prescriptions = defaultPrescriptionSource.list();

    return (
      <div className="space-y-4 pt-2">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-2xl font-bold text-ink">Parchi chuniye</h2>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title="Photo se chuniye"
            aria-label="Photo se chuniye"
            className="w-11 h-11 rounded-full bg-white border border-ink/15 flex items-center justify-center text-teal hover:bg-marigold-soft transition-colors"
          >
            <Camera className="w-5 h-5" />
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handlePhotoFileChange}
            className="hidden"
          />
        </div>

        <div className="space-y-3">
          {prescriptions.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => onSelectPrescription(p.id)}
              className="w-full min-h-[64px] rounded-card bg-white border border-ink/10 p-5 text-left shadow-sm hover:border-teal transition-all flex items-center justify-between gap-3"
            >
              <div className="flex items-start gap-3 min-w-0">
                <div className="w-11 h-11 rounded-2xl bg-teal/10 text-teal flex items-center justify-center shrink-0">
                  <FileText className="w-6 h-6" />
                </div>
                <div className="min-w-0">
                  <div className="text-[20px] font-bold text-ink leading-snug">
                    {p.label}
                  </div>
                  <div className="mt-1">
                    <Chip variant="tag">{SCREEN_TEXTS.fictionalTag}</Chip>
                  </div>
                </div>
              </div>
            </button>
          ))}
        </div>
      </div>
    );
  }

  // 3. VERIFY SCREEN
  if (state.patientScreen === 'verify') {
    if (state.selectedPrescriptionStatus === 'unclear') {
      return (
        <div className="flex-1 flex flex-col justify-center gap-5 py-4">
          <Card className="bg-alert-bg border-alert/30 space-y-3">
            <div className="flex items-center gap-2.5 text-alert font-bold text-[20px]">
              <AlertCircle className="w-6 h-6 shrink-0" />
              <span>Saaf nahi hai</span>
            </div>
            <p className="text-[20px] text-ink font-semibold leading-relaxed">
              {SCREEN_TEXTS.unclearMessage}
            </p>
          </Card>

          <button
            type="button"
            onClick={onBackToParchi}
            className="w-full min-h-[64px] rounded-full bg-teal text-white text-[20px] font-bold hover:bg-teal-dark"
          >
            Doosri parchi chuniye
          </button>
        </div>
      );
    }

    const med = state.medicines[state.verifyIndex];
    if (!med) {
      return null;
    }

    const timeLabel = timeOfDayLabelRoman(med.timeOfDay) ?? 'Samay nahi likha';

    return (
      <div className="space-y-4 pt-2">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-bold text-ink">Dawai confirm karein</h2>
          <Chip variant="grey">
            {state.verifyIndex + 1} / {state.medicines.length}
          </Chip>
        </div>

        <Card className="space-y-3 border border-teal/15">
          <div className="text-2xl font-bold text-teal">{med.name}</div>
          <div className="text-[20px] font-semibold text-ink">{timeLabel}</div>
          {med.foodInstruction ? (
            <div className="text-[20px] text-ink-muted">
              {med.foodInstruction}
            </div>
          ) : null}
          <div className="pt-2 border-t border-ink/10 text-base text-ink-muted">
            {med.sourceText}
          </div>
        </Card>

        <div className="space-y-2.5 pt-1">
          <button
            type="button"
            onClick={() => onConfirmMedicine(true)}
            className="w-full min-h-[64px] rounded-full bg-teal text-white text-[20px] font-bold hover:bg-teal-dark transition-colors"
          >
            Sahi hai
          </button>

          <button
            type="button"
            onClick={onReplayVerify}
            className="w-full min-h-[64px] rounded-full bg-white border border-ink/15 text-ink text-[20px] font-bold inline-flex items-center justify-center gap-2 hover:bg-marigold-soft/40 transition-colors"
          >
            <Volume2 className="w-5 h-5 text-teal" />
            <span>Dobara suniye</span>
          </button>

          <button
            type="button"
            onClick={() => onConfirmMedicine(false)}
            className="w-full min-h-[52px] rounded-full text-ink-muted text-base font-semibold hover:bg-chip-grey/60 transition-colors"
          >
            Yeh dawai nahi leni
          </button>
        </div>
      </div>
    );
  }

  // 4. SETUP SCREEN
  if (state.patientScreen === 'setup') {
    const confirmedMeds = state.medicines.filter((m) => m.confirmed);

    return (
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSaveSetup({
            patientName,
            familyName,
            relation,
            familyMobile,
          });
        }}
        className="space-y-4 pt-1 pb-2"
      >
        <h2 className="text-2xl font-bold text-ink">Samay aur jaankari</h2>

        <div className="space-y-3">
          {confirmedMeds.map((med) => {
            const missing = needsUserTimeInput(med);
            return (
              <Card key={med.id} className="space-y-2.5">
                <div className="text-[20px] font-bold text-ink">{med.name}</div>
                {missing ? (
                  <p className="text-base font-semibold text-alert bg-alert-bg rounded-2xl px-3 py-2">
                    {SCREEN_TEXTS.missingTimeMessage}
                  </p>
                ) : null}

                {med.doseTimes.length === 0 ? (
                  <div className="flex items-center gap-2">
                    <Clock className="w-5 h-5 text-teal shrink-0" />
                    <TimePicker12h
                      ariaLabel={`${med.name} samay`}
                      value=""
                      onChange={(val) =>
                        onUpdateDoseTimes(med.id, val ? [val] : [])
                      }
                    />
                  </div>
                ) : (
                  <div className="space-y-2">
                    {med.doseTimes.map((t, idx) => (
                      <div key={idx} className="flex items-center gap-2">
                        <Clock className="w-5 h-5 text-teal shrink-0" />
                        <TimePicker12h
                          ariaLabel={`${med.name} samay ${idx + 1}`}
                          value={t}
                          onChange={(val) => {
                            const next = [...med.doseTimes];
                            if (val) {
                              next[idx] = val;
                              onUpdateDoseTimes(med.id, next);
                            } else {
                              next.splice(idx, 1);
                              onUpdateDoseTimes(med.id, next);
                            }
                          }}
                        />
                      </div>
                    ))}
                  </div>
                )}
              </Card>
            );
          })}
        </div>

        <Card className="space-y-3">
          <div>
            <label className="block text-base font-semibold text-ink-muted mb-1">
              Mareez ka naam
            </label>
            <input
              type="text"
              value={patientName}
              onChange={(e) => setPatientName(e.target.value)}
              className="w-full rounded-2xl border border-ink/15 bg-screen px-3.5 py-2.5 text-[20px] font-semibold"
            />
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <div>
              <label className="block text-base font-semibold text-ink-muted mb-1">
                Parivaar
              </label>
              <input
                type="text"
                value={familyName}
                onChange={(e) => setFamilyName(e.target.value)}
                className="w-full rounded-2xl border border-ink/15 bg-screen px-3.5 py-2.5 text-[20px] font-semibold"
              />
            </div>
            <div>
              <label className="block text-base font-semibold text-ink-muted mb-1">
                Rishta
              </label>
              <input
                type="text"
                value={relation}
                onChange={(e) => setRelation(e.target.value)}
                className="w-full rounded-2xl border border-ink/15 bg-screen px-3.5 py-2.5 text-[20px] font-semibold"
              />
            </div>
          </div>

          <div>
            <label className="block text-base font-semibold text-ink-muted mb-1">
              Mobile number
            </label>
            <input
              type="tel"
              value={familyMobile}
              placeholder="9876543210"
              onChange={(e) => setFamilyMobile(e.target.value)}
              className="w-full rounded-2xl border border-ink/15 bg-screen px-3.5 py-2.5 text-[20px] font-semibold"
            />
          </div>
        </Card>

        <button
          type="submit"
          className="w-full min-h-[64px] rounded-full bg-teal text-white text-[20px] font-bold hover:bg-teal-dark transition-colors"
        >
          Save karein
        </button>
      </form>
    );
  }

  // 5. CODE SCREEN
  if (state.patientScreen === 'code') {
    const code = state.profile.code;
    return (
      <div className="flex-1 flex flex-col justify-center gap-5 py-4 text-center">
        <Card className="space-y-3 border border-teal/15">
          <div className="text-base font-semibold text-ink-muted">
            Parivaar ko yeh code dein
          </div>
          <div
            data-testid="patient-family-code"
            className="text-4xl font-bold tracking-[0.22em] text-teal py-2"
          >
            {code}
          </div>
          <button
            type="button"
            onClick={() => {
              if (navigator.clipboard) {
                navigator.clipboard.writeText(code).catch(() => {});
              }
              setCopiedCode(true);
              setTimeout(() => setCopiedCode(false), 2000);
            }}
            className="w-full min-h-[64px] rounded-full bg-marigold text-ink text-[20px] font-bold inline-flex items-center justify-center gap-2"
          >
            {copiedCode ? <Check className="w-5 h-5" /> : <Copy className="w-5 h-5" />}
            <span>{copiedCode ? 'Code copy ho gaya' : 'Code copy karein'}</span>
          </button>
        </Card>

        <p className="text-base text-ink-muted font-medium">
          Parivaar phone par &quot;Jodein&quot; dabayein
        </p>

        <button
          type="button"
          onClick={onGoToHome}
          className="w-full min-h-[56px] rounded-full bg-white border border-ink/15 text-ink text-lg font-bold"
        >
          Dawai screen dekhein
        </button>
      </div>
    );
  }

  // 6. HOME SCREEN (DAWAI OR HISTORY TAB)
  if (state.patientTab === 'history') {
    return <HistoryView historyDays={state.historyDays} />;
  }

  if (photoModal) {
    return photoModal;
  }

  const askingDose = getActiveAskingDose(state.doses);
  const unconfirmedDose = getUnconfirmedDose(state.doses);
  const nextPendingDose = getNextPendingDose(state.doses);
  const heroDose = askingDose ?? unconfirmedDose ?? nextPendingDose;

  return (
    <div className="space-y-3 pt-1">
      {voiceBanner ? (
        <div className="rounded-2xl bg-marigold-soft border border-marigold/40 px-4 py-2.5 flex items-center justify-between gap-2 text-sm font-semibold text-ink">
          <span>{voiceBanner}</span>
          <button
            type="button"
            onClick={onDismissVoiceBanner}
            aria-label="Banner band karein"
            className="p-1 rounded-full hover:bg-black/5"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      ) : null}

      <div className="flex items-center justify-between text-sm font-semibold text-ink-muted px-1">
        <span>
          {state.session.mode === 'demo'
            ? `Samay: ${formatVirtualTime12h(state.demoClockMs)}`
            : 'Aaj ka schedule'}
        </span>
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          title="Photo se chuniye"
          aria-label="Photo se chuniye"
          className="w-9 h-9 rounded-full bg-white border border-ink/10 flex items-center justify-center text-teal hover:bg-marigold-soft transition-colors"
        >
          <Camera className="w-4 h-4" />
        </button>
        <input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handlePhotoFileChange}
          className="hidden"
        />
      </div>

      {heroDose ? (
        <div className="rounded-card bg-gradient-to-br from-teal to-teal-dark text-white p-5 shadow-md space-y-3">
          <div className="flex items-center justify-between">
            <span className="text-base font-semibold text-white/80">
              {SCREEN_TEXTS.heroLabel}
            </span>
            <span className="text-sm font-semibold text-white/80">
              {heroDose.period}
            </span>
          </div>

          <div className="text-4xl font-bold tracking-tight">
            {formatTime12h(heroDose.time)}
          </div>

          <div>
            <div className="text-2xl font-bold leading-snug">
              {heroDose.medicineName}
            </div>
            {heroDose.foodInstruction ? (
              <div className="text-[20px] text-white/85">
                {heroDose.foodInstruction}
              </div>
            ) : null}
          </div>

          {heroDose.status === 'asking' ? (
            <div className="rounded-2xl bg-white/15 px-4 py-2.5 text-[20px] font-bold text-marigold-soft">
              {SCREEN_TEXTS.askingLine(heroDose.asks)}
            </div>
          ) : null}

          {state.familyCallNote ? (
            <div className="rounded-2xl bg-white/15 px-3.5 py-2 text-base font-semibold text-white">
              {state.familyCallNote}
            </div>
          ) : null}

          <button
            type="button"
            onClick={() => onMarkTaken(heroDose.id)}
            className="w-full min-h-[64px] rounded-full bg-marigold text-ink text-[22px] font-bold shadow-sm hover:brightness-95 active:scale-[0.99] transition-all"
          >
            {SCREEN_TEXTS.leLiButton}
          </button>
        </div>
      ) : state.doses.length > 0 ? (
        <Card className="bg-success-bg border-success/20 text-success flex items-center gap-3 p-5">
          <CheckCircle2 className="w-8 h-8 shrink-0" />
          <div className="text-[20px] font-bold">
            Aaj ki sabhi dawai ho gayi
          </div>
        </Card>
      ) : null}

      <DoseList doses={state.doses} />
    </div>
  );
}
