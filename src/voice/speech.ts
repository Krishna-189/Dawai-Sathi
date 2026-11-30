import { toDevanagariSpeech } from '../core/texts';

export type VoiceSupportStatus = 'ok' | 'no-speech' | 'no-mic' | 'mic-denied';

export interface SpeechCallbacks {
  onEnd?: () => void;
  onError?: () => void;
}

export interface RecognitionCallbacks {
  onResult: (transcript: string) => void;
  onError: (errorCode: string) => void;
  onEnd?: () => void;
}

interface SpeechRecognitionInstance {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  continuous: boolean;
  onresult: ((event: SpeechRecognitionResultEvent) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
  start(): void;
  stop(): void;
  abort(): void;
}

interface SpeechRecognitionResultEvent {
  results: {
    [index: number]: {
      [index: number]: {
        transcript: string;
      };
    };
    length: number;
  };
}

type SpeechRecognitionCtor = new () => SpeechRecognitionInstance;

function getRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as Record<string, unknown>;
  const ctor = w.SpeechRecognition ?? w.webkitSpeechRecognition;
  return typeof ctor === 'function' ? (ctor as SpeechRecognitionCtor) : null;
}

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}

export function isSpeechRecognitionSupported(): boolean {
  return getRecognitionCtor() !== null;
}

export function unlockSpeechSynthesis(): boolean {
  if (!isSpeechSynthesisSupported()) return false;
  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance('');
    utterance.lang = 'hi-IN';
    utterance.volume = 0;
    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    return false;
  }
}

function pickHindiVoice(): SpeechSynthesisVoice | null {
  const voices = window.speechSynthesis.getVoices();
  return (
    voices.find((v) => v.lang.toLowerCase() === 'hi-in') ??
    voices.find((v) => v.lang.toLowerCase().startsWith('hi')) ??
    null
  );
}

function getVoicesReady(onReady: () => void): void {
  if (window.speechSynthesis.getVoices().length > 0) {
    onReady();
    return;
  }
  let done = false;
  const finish = () => {
    if (done) return;
    done = true;
    window.speechSynthesis.removeEventListener?.('voiceschanged', finish);
    onReady();
  };
  window.speechSynthesis.addEventListener?.('voiceschanged', finish);
  setTimeout(finish, 250);
}

export function speakHindi(text: string, callbacks?: SpeechCallbacks): void {
  if (!isSpeechSynthesisSupported()) {
    callbacks?.onError?.();
    return;
  }
  try {
    window.speechSynthesis.cancel();
    const spokenText = toDevanagariSpeech(text);
    getVoicesReady(() => {
      try {
        const utterance = new SpeechSynthesisUtterance(spokenText);
        utterance.lang = 'hi-IN';
        utterance.rate = 0.85;
        utterance.pitch = 1;
        utterance.volume = 1;

        const hiVoice = pickHindiVoice();
        if (hiVoice) {
          utterance.voice = hiVoice;
        }

        utterance.onend = () => {
          callbacks?.onEnd?.();
        };
        utterance.onerror = () => {
          callbacks?.onError?.();
        };
        window.speechSynthesis.speak(utterance);
      } catch {
        callbacks?.onError?.();
      }
    });
  } catch {
    callbacks?.onError?.();
  }
}

export function cancelSpeechSynthesis(): void {
  if (!isSpeechSynthesisSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore
  }
}

export function createHindiRecognizer(
  callbacks: RecognitionCallbacks
): { stop: () => void; abort: () => void } | null {
  const Ctor = getRecognitionCtor();
  if (!Ctor) {
    callbacks.onError('not-supported');
    return null;
  }

  try {
    const recognition = new Ctor();
    recognition.lang = 'hi-IN';
    recognition.interimResults = false;
    recognition.maxAlternatives = 3;
    recognition.continuous = false;

    recognition.onresult = (event) => {
      const lastIdx = event.results.length - 1;
      const transcript = event.results[lastIdx]?.[0]?.transcript ?? '';
      callbacks.onResult(transcript);
    };

    recognition.onerror = (event) => {
      callbacks.onError(event.error || 'unknown');
    };

    recognition.onend = () => {
      callbacks.onEnd?.();
    };

    recognition.start();
    return {
      stop: () => {
        try {
          recognition.stop();
        } catch {
          // ignore
        }
      },
      abort: () => {
        try {
          recognition.abort();
        } catch {
          // ignore
        }
      },
    };
  } catch {
    callbacks.onError('start-failed');
    return null;
  }
}
