import { describe, expect, it, vi } from 'vitest';
import { DawaiStore } from '../src/store/store';
import type { SpeechAdapter } from '../src/voice/voiceChannel';

const noopAdapter: SpeechAdapter = {
  speak: () => {},
  cancelSpeak: () => {},
  listen: () => () => {},
};

describe('store', () => {
  it('propagates profile edits to both sides and clears everything on reset', () => {
    const store = new DawaiStore(noopAdapter, false);

    store.startOnboarding();
    store.selectPrescription('clear');
    store.confirmCurrentMedicine(true); // Telmisartan
    store.confirmCurrentMedicine(true); // Metformin
    store.confirmCurrentMedicine(true); // Vitamin D3
    store.saveSetup({
      patientName: 'Mohan ji',
      familyName: 'Priya',
      relation: 'Beti',
      familyMobile: '9876543210',
    });

    let state = store.getState();
    expect(state.profile.patientName).toBe('Mohan ji');
    expect(state.profile.familyName).toBe('Priya');
    expect(state.profile.code).toHaveLength(6);
    expect(state.prefilledCode).toBe(state.profile.code);

    store.updateProfile({ patientName: 'Ramesh ji', familyName: 'Sunita' });
    state = store.getState();
    expect(state.profile.patientName).toBe('Ramesh ji');
    expect(state.profile.familyName).toBe('Sunita');

    store.reset();
    state = store.getState();
    expect(state.patientScreen).toBe('start');
    expect(state.session.connected).toBe(false);
    expect(state.session.phase).toBe(1);
    expect(state.doses).toEqual([]);
    expect(state.prefilledCode).toBe('');
    store.destroy();
  });

  it('works cleanly when localStorage throws', () => {
    const getItemSpy = vi
      .spyOn(Storage.prototype, 'getItem')
      .mockImplementation(() => {
        throw new Error('blocked');
      });
    const setItemSpy = vi
      .spyOn(Storage.prototype, 'setItem')
      .mockImplementation(() => {
        throw new Error('blocked');
      });

    const store = new DawaiStore(noopAdapter, true);
    store.startOnboarding();
    expect(store.getState().patientScreen).toBe('parchi');
    store.reset();
    expect(store.getState().patientScreen).toBe('start');
    store.destroy();

    getItemSpy.mockRestore();
    setItemSpy.mockRestore();
  });
});
