import { describe, expect, it } from 'vitest';
import { detectConfirmIntent } from '../src/core/confirm';

describe('confirm', () => {
  it('detects yes phrases in Hinglish and Hindi', () => {
    for (const phrase of [
      'haan',
      'ha',
      'ji haan',
      'sahi hai',
      'theek hai',
      'bilkul',
      'le li',
      'le li hai',
      'हाँ मैंने ले ली',
      'ले ली है',
      'सही है',
    ]) {
      expect(detectConfirmIntent(phrase)).toBe('yes');
    }
  });

  it('detects no phrases in Hinglish and Hindi', () => {
    for (const phrase of [
      'nahi',
      'nahin',
      'abhi nahi',
      'nahi li',
      'galat',
      'नहीं',
      'अभी नहीं',
    ]) {
      expect(detectConfirmIntent(phrase)).toBe('no');
    }
  });

  it('returns unclear for unrecognized speech', () => {
    expect(detectConfirmIntent('kal mausam kaisa hai')).toBe('unclear');
    expect(detectConfirmIntent('')).toBe('unclear');
  });
});
