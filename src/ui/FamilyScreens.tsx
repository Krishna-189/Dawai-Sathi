import { useEffect, useRef, useState } from 'react';
import { getUnconfirmedDose } from '../core/reminders';
import { formatTime12h, SCREEN_TEXTS } from '../core/texts';
import { isFamilyCodeValid } from '../store/store';
import type { AppState } from '../store/types';
import { Card } from './Card';
import { DoseList } from './DoseList';
import { HistoryView } from './HistoryView';
import { Bell, CheckCircle2, Phone } from './Icons';

interface FamilyScreensProps {
  state: AppState;
  onConnect: (code: string) => boolean;
  onCallMissingMobile: () => void;
  onTalkedClick: () => void;
}

export function FamilyScreens({
  state,
  onConnect,
  onCallMissingMobile,
  onTalkedClick,
}: FamilyScreensProps) {
  const [digits, setDigits] = useState<string[]>(['', '', '', '', '', '']);
  const [connectError, setConnectError] = useState<string | null>(null);
  const [focusedIndex, setFocusedIndex] = useState<number | null>(null);
  const [validationState, setValidationState] = useState<'idle' | 'valid' | 'invalid'>('idle');
  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const clearTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (clearTimerRef.current) {
        clearTimeout(clearTimerRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (state.prefilledCode && state.prefilledCode.length === 6) {
      setDigits(state.prefilledCode.split(''));
      setConnectError(null);
      setValidationState('valid');
    } else if (!state.prefilledCode && !state.session.connected) {
      setDigits(['', '', '', '', '', '']);
      setValidationState('idle');
    }
  }, [state.prefilledCode, state.session.connected]);

  function validateCode(nextDigits: string[]) {
    if (clearTimerRef.current) {
      clearTimeout(clearTimerRef.current);
      clearTimerRef.current = null;
    }
    const joined = nextDigits.join('');
    if (joined.length < 6) {
      setValidationState('idle');
      return;
    }
    const isValid = isFamilyCodeValid(joined, state.profile.code);
    if (isValid) {
      setValidationState('valid');
      setConnectError(null);
    } else {
      setValidationState('invalid');
      clearTimerRef.current = setTimeout(() => {
        setDigits(['', '', '', '', '', '']);
        setValidationState('idle');
        inputRefs.current[0]?.focus();
      }, 600);
    }
  }

  function applyPastedCode(raw: string) {
    const clean = raw.replace(/\D/g, '').slice(0, 6);
    const next = ['', '', '', '', '', ''];
    clean.split('').forEach((ch, idx) => {
      next[idx] = ch;
    });
    setDigits(next);
    setConnectError(null);
    const targetIdx = Math.min(clean.length, 5);
    inputRefs.current[targetIdx]?.focus();
    validateCode(next);
  }

  function handleDigitChange(index: number, value: string) {
    const clean = value.replace(/\D/g, '');
    if (clean.length > 1) {
      applyPastedCode(clean);
      return;
    }
    const next = [...digits];
    next[index] = clean;
    setDigits(next);
    setConnectError(null);
    if (clean && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
    validateCode(next);
  }

  function handleKeyDown(index: number, e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Backspace') {
      if (!digits[index] && index > 0) {
        e.preventDefault();
        const next = [...digits];
        next[index - 1] = '';
        setDigits(next);
        setValidationState('idle');
        setConnectError(null);
        inputRefs.current[index - 1]?.focus();
      } else {
        setValidationState('idle');
        setConnectError(null);
      }
    } else if (e.key === 'ArrowLeft' && index > 0) {
      e.preventDefault();
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === 'ArrowRight' && index < 5) {
      e.preventDefault();
      inputRefs.current[index + 1]?.focus();
    }
  }

  // 1. CONNECT SCREEN
  if (!state.session.connected) {
    const joined = digits.join('');

    return (
      <div className="flex-1 flex flex-col justify-center gap-5 py-4">
        <Card className="space-y-5 text-center">
          <h2 className="text-2xl font-bold text-ink">
            Mareez ka code daalein
          </h2>

          <div
            className={`grid grid-cols-6 gap-2 ${
              validationState === 'invalid' ? 'animate-code-shake' : ''
            }`}
          >
            {digits.map((d, idx) => {
              const isFocused = focusedIndex === idx;
              const boxTone =
                validationState === 'valid'
                  ? 'border-success bg-success-bg text-success'
                  : validationState === 'invalid'
                    ? 'border-alert bg-alert-bg text-alert'
                    : isFocused
                      ? 'border-teal ring-2 ring-teal/25 bg-screen text-ink'
                      : 'border-ink/15 bg-screen text-ink';

              return (
                <div key={idx} className="relative flex items-center justify-center">
                  <input
                    ref={(el) => {
                      inputRefs.current[idx] = el;
                    }}
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    aria-label={`Code ank ${idx + 1}`}
                    value={d}
                    onFocus={() => setFocusedIndex(idx)}
                    onBlur={() =>
                      setFocusedIndex((prev) => (prev === idx ? null : prev))
                    }
                    onChange={(e) => handleDigitChange(idx, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(idx, e)}
                    onPaste={(e) => {
                      e.preventDefault();
                      applyPastedCode(e.clipboardData.getData('text'));
                    }}
                    className={`w-full h-14 rounded-2xl border-2 text-center text-2xl font-bold caret-transparent focus:outline-none transition-colors ${boxTone}`}
                  />
                  {isFocused && !d && validationState === 'idle' ? (
                    <span
                      aria-hidden="true"
                      className="pointer-events-none absolute w-[2px] h-7 bg-teal animate-caret-blink"
                    />
                  ) : null}
                </div>
              );
            })}
          </div>

          {connectError ? (
            <p className="text-base font-semibold text-alert">{connectError}</p>
          ) : null}

          <button
            type="button"
            onClick={() => {
              const ok = onConnect(joined);
              if (!ok) {
                setConnectError('Sahi 6-digit code daalein');
              }
            }}
            className="w-full min-h-[64px] rounded-full bg-teal text-white text-[20px] font-bold hover:bg-teal-dark transition-colors"
          >
            Jodein
          </button>
        </Card>
      </div>
    );
  }

  // 2. HISTORY TAB
  if (state.familyTab === 'history') {
    return <HistoryView historyDays={state.historyDays} />;
  }

  // 3. HOME STATUS TAB
  const unconfirmedDose = getUnconfirmedDose(state.doses);

  function handleCallClick() {
    const mobile = state.profile.familyMobile.replace(/\s+/g, '');
    if (!mobile) {
      onCallMissingMobile();
      return;
    }
    window.location.href = `tel:${mobile}`;
  }

  return (
    <div className="space-y-3 pt-1">
      {unconfirmedDose ? (
        <>
          <div className="rounded-card bg-alert text-white p-5 shadow-md space-y-3">
            <div className="flex items-start gap-3">
              <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center shrink-0">
                <Bell className="w-6 h-6" />
              </div>
              <div className="space-y-1">
                <div className="text-[20px] font-bold leading-snug">
                  {SCREEN_TEXTS.familyAlertTitle(unconfirmedDose.period)}
                </div>
                <div className="text-base font-semibold text-white/90">
                  {unconfirmedDose.medicineName} ·{' '}
                  {formatTime12h(unconfirmedDose.time)}
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={handleCallClick}
              className="w-full min-h-[64px] rounded-full bg-white text-alert text-[20px] font-bold inline-flex items-center justify-center gap-2 shadow-sm hover:bg-white/95 transition-colors"
            >
              <Phone className="w-5 h-5" />
              <span>{SCREEN_TEXTS.callButton}</span>
            </button>

            <div className="flex justify-center pt-1">
              <button
                type="button"
                onClick={onTalkedClick}
                className="text-base font-semibold text-white/95 underline underline-offset-4 hover:text-white py-1 px-3"
              >
                {SCREEN_TEXTS.familyReplyButton}
              </button>
            </div>
          </div>

          <Card className="bg-white border border-alert/20 rounded-card p-4 text-[20px] font-medium text-ink leading-snug">
            &ldquo;
            {SCREEN_TEXTS.familyAlertBubble(
              state.profile.patientName,
              unconfirmedDose.period
            )}
            &rdquo;
          </Card>
        </>
      ) : state.doses.length > 0 ? (
        <Card className="bg-success-bg border-success/20 text-success flex items-center gap-3 p-5">
          <CheckCircle2 className="w-8 h-8 shrink-0" />
          <div className="text-2xl font-bold">{SCREEN_TEXTS.familyAllGood}</div>
        </Card>
      ) : null}

      <DoseList doses={state.doses} />
    </div>
  );
}
