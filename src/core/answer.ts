import { SPEECH_TEXTS } from './texts';

const MEDICAL_ADVICE_PATTERNS = [
  // Dose / missed dose / double dose / skipping
  'kitni goli',
  'kitna dose',
  'double dose',
  'do goli',
  'bhool gaya',
  'bhool gayi',
  'miss ho',
  'missed dose',
  'chhoot',
  'band kar',
  'badha',
  'kam kar',
  'kab tak',
  // Side effects / symptoms / safety
  'side effect',
  'nuksan',
  'chakkar',
  'ultee',
  'ulti',
  'dard',
  'pet dard',
  'khujli',
  'safe hai',
  'unsafe',
  'khatra',
  'reaction',
  'bukhar',
  'dosage',
  // Devanagari equivalents
  'कितनी गोली',
  'डबल डोज़',
  'भूल गया',
  'भूल गई',
  'नुकसान',
  'चक्कर',
  'दर्द',
  'सुरक्षित',
  'साइड इफेक्ट',
];

export interface SafetyReply {
  refused: boolean;
  speechText: string | null;
}

export function checkSafetyQuestion(transcript: string): SafetyReply {
  const norm = transcript.toLowerCase().trim();
  if (!norm) {
    return { refused: false, speechText: null };
  }

  const isMedicalAdvice = MEDICAL_ADVICE_PATTERNS.some((pattern) =>
    norm.includes(pattern)
  );

  if (isMedicalAdvice) {
    return {
      refused: true,
      speechText: SPEECH_TEXTS.refusal,
    };
  }

  return { refused: false, speechText: null };
}
