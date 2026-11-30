export type ConfirmIntent = 'yes' | 'no' | 'unclear';

const YES_PHRASES = [
  'le li hai',
  'le li',
  'ji haan',
  'sahi hai',
  'theek hai',
  'bilkul',
  'haan',
  'ha',
  'ha maine le li hai',
  'ले ली है',
  'ले ली',
  'जी हाँ',
  'हाँ',
  'सही है',
  'ठीक है',
  'बिल्कुल',
  'yes',
];

const NO_PHRASES = [
  'abhi nahi',
  'nahi li',
  'nahin',
  'nahi',
  'galat',
  'अभी नहीं',
  'नहीं ली',
  'नहीं',
  'गलत',
  'no',
];

function normalize(input: string): string {
  return input
    .toLowerCase()
    .replace(/[.,!?।]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function containsPhrase(normalized: string, phrase: string): boolean {
  if (!normalized) return false;
  if (normalized === phrase) return true;
  const padded = ` ${normalized} `;
  return padded.includes(` ${phrase} `);
}

export function detectConfirmIntent(transcript: string): ConfirmIntent {
  const norm = normalize(transcript);
  if (!norm) {
    return 'unclear';
  }

  // Check negative phrases first so "nahi li" or "abhi nahi" isn't confused
  for (const phrase of NO_PHRASES) {
    if (containsPhrase(norm, phrase)) {
      return 'no';
    }
  }

  for (const phrase of YES_PHRASES) {
    if (containsPhrase(norm, phrase)) {
      return 'yes';
    }
  }

  return 'unclear';
}
