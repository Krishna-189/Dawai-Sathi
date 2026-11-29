import type { VoiceSide } from '../store/types';

export interface SpeechAdapter {
  speak(text: string, onEnd?: () => void): void;
  cancelSpeak(): void;
  listen(
    durationMs: number,
    onResult: (transcript: string) => void,
    onError: (code: string) => void,
    onEnd?: () => void
  ): () => void;
}

/**
 * Coordinates a single active voice side ("patient" | "family").
 * - Only the active side can speak or listen.
 * - Switching sides cancels any ongoing speech or recognition immediately.
 */
export class VoiceChannel {
  private activeVoice: VoiceSide;
  private readonly adapter: SpeechAdapter;
  private stopCurrentListen: (() => void) | null = null;
  private listenTimeoutId: ReturnType<typeof setTimeout> | null = null;
  private isListeningState = false;
  private listeningSide: VoiceSide | null = null;
  private listeners = new Set<() => void>();

  constructor(adapter: SpeechAdapter, initialSide: VoiceSide = 'patient') {
    this.adapter = adapter;
    this.activeVoice = initialSide;
  }

  subscribe(fn: () => void): () => void {
    this.listeners.add(fn);
    return () => {
      this.listeners.delete(fn);
    };
  }

  private emit(): void {
    this.listeners.forEach((fn) => fn());
  }

  getActiveVoice(): VoiceSide {
    return this.activeVoice;
  }

  getListeningSide(): VoiceSide | null {
    return this.isListeningState ? this.listeningSide : null;
  }

  setActiveVoice(side: VoiceSide): void {
    if (this.activeVoice === side) return;
    this.cancelAll();
    this.activeVoice = side;
    this.emit();
  }

  cancelAll(): void {
    this.adapter.cancelSpeak();
    this.stopListening();
  }

  stopListening(): void {
    if (this.listenTimeoutId !== null) {
      clearTimeout(this.listenTimeoutId);
      this.listenTimeoutId = null;
    }
    if (this.stopCurrentListen) {
      const stopFn = this.stopCurrentListen;
      this.stopCurrentListen = null;
      stopFn();
    }
    if (this.isListeningState) {
      this.isListeningState = false;
      this.listeningSide = null;
      this.emit();
    }
  }

  speak(side: VoiceSide, text: string, onEnd?: () => void): boolean {
    if (side !== this.activeVoice) {
      return false;
    }
    this.stopListening();
    this.adapter.speak(text, () => {
      if (this.activeVoice === side) {
        onEnd?.();
      }
    });
    return true;
  }

  listen(
    side: VoiceSide,
    durationMs: number,
    onResult: (transcript: string) => void,
    onError: (code: string) => void,
    onEnd?: () => void
  ): boolean {
    if (side !== this.activeVoice) {
      return false;
    }
    this.stopListening();
    this.isListeningState = true;
    this.listeningSide = side;
    this.emit();

    const stopFn = this.adapter.listen(
      durationMs,
      (transcript) => {
        this.stopListening();
        if (this.activeVoice === side) {
          onResult(transcript);
        }
      },
      (code) => {
        this.stopListening();
        if (this.activeVoice === side) {
          onError(code);
        }
      },
      () => {
        this.stopListening();
        if (this.activeVoice === side) {
          onEnd?.();
        }
      }
    );

    this.stopCurrentListen = stopFn;
    this.listenTimeoutId = setTimeout(() => {
      this.stopListening();
      if (this.activeVoice === side) {
        onEnd?.();
      }
    }, durationMs);

    return true;
  }
}
