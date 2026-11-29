import { describe, expect, it } from 'vitest';
import { checkSafetyQuestion } from '../src/core/answer';
import { SPEECH_TEXTS } from '../src/core/texts';

describe('answer safety layer', () => {
  it('refuses dose, missed-dose, and side-effect advice', () => {
    const questions = [
      'Dawai miss ho gayi toh kya double dose le loon?',
      'Kitni goli khaani hai?',
      'Is dawai se chakkar ya side effect hota hai kya?',
      'Kya yeh dawai safe hai?',
    ];

    for (const q of questions) {
      const res = checkSafetyQuestion(q);
      expect(res.refused).toBe(true);
      expect(res.speechText).toBe(SPEECH_TEXTS.refusal);
    }
  });

  it('does not refuse normal confirmation utterances', () => {
    const res = checkSafetyQuestion('Haan maine dawai le li');
    expect(res.refused).toBe(false);
    expect(res.speechText).toBeNull();
  });
});
