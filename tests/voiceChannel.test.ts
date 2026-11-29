import { describe, expect, it, vi } from 'vitest';
import { VoiceChannel, type SpeechAdapter } from '../src/voice/voiceChannel';

function createMockAdapter() {
  const spoken: string[] = [];
  const cancelSpeak = vi.fn();
  const stopListen = vi.fn();

  const adapter: SpeechAdapter = {
    speak: (text) => {
      spoken.push(text);
    },
    cancelSpeak,
    listen: () => stopListen,
  };

  return { adapter, spoken, cancelSpeak, stopListen };
}

describe('voiceChannel', () => {
  it('allows only the active side to speak and listen', () => {
    const { adapter, spoken } = createMockAdapter();
    const channel = new VoiceChannel(adapter, 'patient');

    expect(channel.speak('family', 'Alert')).toBe(false);
    expect(spoken).toEqual([]);

    expect(channel.speak('patient', 'Namaste')).toBe(true);
    expect(spoken).toEqual(['Namaste']);

    expect(channel.listen('family', 8000, () => {}, () => {})).toBe(false);
    expect(channel.listen('patient', 8000, () => {}, () => {})).toBe(true);
  });

  it('cancels ongoing speech and listening immediately when switching sides', () => {
    const { adapter, cancelSpeak, stopListen } = createMockAdapter();
    const channel = new VoiceChannel(adapter, 'patient');

    channel.listen('patient', 8000, () => {}, () => {});
    channel.setActiveVoice('family');

    expect(cancelSpeak).toHaveBeenCalledTimes(1);
    expect(stopListen).toHaveBeenCalledTimes(1);
    expect(channel.getActiveVoice()).toBe('family');
    expect(channel.getListeningSide()).toBeNull();
  });
});
