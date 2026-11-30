import type { PeriodDevanagari, PeriodRoman } from '../store/types';

const HOUR_WORDS_HI: Record<number, string> = {
  1: 'एक',
  2: 'दो',
  3: 'तीन',
  4: 'चार',
  5: 'पाँच',
  6: 'छह',
  7: 'सात',
  8: 'आठ',
  9: 'नौ',
  10: 'दस',
  11: 'ग्यारह',
  12: 'बारह',
};

export function periodRomanToDevanagari(period: PeriodRoman): PeriodDevanagari {
  switch (period) {
    case 'Subah':
      return 'सुबह';
    case 'Dopahar':
      return 'दोपहर';
    case 'Shaam':
      return 'शाम';
    case 'Raat':
      return 'रात';
  }
}

export function timeToDevanagariHour(timeHHMM: string): string {
  const [hourStr] = timeHHMM.split(':');
  const h24 = Number.parseInt(hourStr, 10);
  if (Number.isNaN(h24)) {
    return 'आठ';
  }
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  return HOUR_WORDS_HI[h12] ?? String(h12);
}

export function formatTime12h(timeHHMM: string): string {
  const [hStr, mStr] = timeHHMM.split(':');
  const h = Number.parseInt(hStr, 10);
  const m = Number.parseInt(mStr, 10);
  if (Number.isNaN(h) || Number.isNaN(m)) {
    return timeHHMM;
  }
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:${String(m).padStart(2, '0')} ${suffix}`;
}

export const SCREEN_TEXTS = {
  appTitle: 'Dawai Saathi',
  appSubtitle: '1 Mareez ki dawai dekhein · 2 Reminder suniye · 3 Parivaar ka alert dekhein',
  patientPanelLabel: (name: string) => `Mareez · ${name}`,
  familyPanelLabel: (name: string, relation: string) =>
    relation ? `Parivaar · ${name} (${relation})` : `Parivaar · ${name}`,
  startButton: 'Shuru karein',
  fictionalTag: 'FICTIONAL DEMO',
  unclearMessage:
    'Yeh jaankari saaf nahi dikh rahi hai. Kripya doctor ya pharmacist se confirm karein.',
  missingTimeMessage: 'Samay likha nahi hai. Aap khud samay chuniye.',
  heroLabel: 'Agla samay',
  afterFood: 'Khaane ke baad',
  leLiButton: 'Le li',
  listTitle: 'Aaj ki dawai',
  chipTaken: 'Le li',
  chipPending: 'Baaki',
  chipUnconfirmed: 'Confirm nahi',
  navDawai: 'Dawai',
  navBolein: 'Bolein',
  navHistory: 'History',
  navMuted: 'Awaaz band',
  familyStatusTitle: (patientName: string) => `${patientName} ka status`,
  familyAllGood: 'Sab theek hai',
  familyAlertTitle: (period: PeriodRoman) =>
    `${period} ki dawai abhi tak confirm nahi hui`,
  familyAlertBubble: (patientName: string, period: PeriodRoman) =>
    `${patientName} ne ${period.toLowerCase()} ki dawai abhi tak confirm nahi ki hai`,
  callButton: 'Phone karein',
  familyReplyButton: 'Maine baat kar li',
  askingLine: (askNumber: number): string => {
    if (askNumber <= 1) return 'Pehli baar poochh raha hoon: Dawai li?';
    if (askNumber === 2) return 'Doosri baar poochh raha hoon: Dawai li?';
    return 'Teesri baar poochh raha hoon: Dawai li?';
  },
  voiceUnsupportedBanner: 'Awaaz ke liye Chrome use karein',
  micDeniedBanner:
    "Mic band hai. Address bar ke paas mic icon dabakar 'Allow' chuniye",
  noMobileNote: 'Mobile number daalein',
};

export const SPEECH_TEXTS = {
  welcome:
    'नमस्ते! मैं दवाई साथी हूँ। एक पर्ची चुनिए, मैं आपको दवाई का समय याद दिलाऊँगा।',
  verify: (
    speechName: string,
    periodDevanagari: string | null,
    hasAfterFood: boolean
  ): string => {
    const parts = [speechName];
    if (periodDevanagari) {
      parts.push(periodDevanagari);
    }
    if (hasAfterFood) {
      parts.push('खाने के बाद');
    }
    return `${parts.join(', ')}। क्या यह सही है?`;
  },
  ask1: (
    patientName: string,
    period: PeriodRoman,
    timeHHMM: string,
    speechName: string
  ): string => {
    const p = periodRomanToDevanagari(period);
    const hour = timeToDevanagariHour(timeHHMM);
    return `${patientName}, ${p} के ${hour} बजे हैं। ${speechName} लेने का समय हो गया है। क्या आपने दवाई ली?`;
  },
  ask2: (patientName: string): string =>
    `${patientName}, दवाई ली या नहीं?`,
  ask3: (speechName: string): string =>
    `मैं तीसरी बार पूछ रहा हूँ। क्या आपने ${speechName} ली?`,
  taken: 'ठीक है, लिख लिया।',
  familyAlert: (
    familyName: string,
    patientName: string,
    period: PeriodRoman
  ): string => {
    const p = periodRomanToDevanagari(period);
    return `${familyName}, ${patientName} ने ${p} की दवाई अभी तक कन्फर्म नहीं की है।`;
  },
  familyCalledPatient: (familyName: string): string =>
    `${familyName} ने फ़ोन किया है।`,
  refusal: 'यह मुझे नहीं पता। कृपया अपने डॉक्टर या फार्मासिस्ट से पूछें।',
  unclearSpeech: 'माफ़ कीजिए, मैं समझा नहीं। कृपया दोबारा बोलिए।',
};

const SPEECH_WORD_MAP: Array<[RegExp, string]> = [
  [/\b60,?000\s*iu\b/gi, 'साठ हजार आई यू'],
  [/\b500\s*mg\b/gi, 'पाँच सौ मिलीग्राम'],
  [/\b40\s*mg\b/gi, 'चालीस मिलीग्राम'],
  [/\b10\s*mg\b/gi, 'दस मिलीग्राम'],
  [/\b5\s*mg\b/gi, 'पाँच मिलीग्राम'],
  [/\bmg\b/gi, 'मिलीग्राम'],
  [/\biu\b/gi, 'आई यू'],
  [/\btab\b/gi, 'तब'],
  [/\bcap\b/gi, 'कैप्सूल'],
];

export function toDevanagariSpeech(text: string): string {
  let out = text;
  for (const [pattern, replacement] of SPEECH_WORD_MAP) {
    out = out.replace(pattern, replacement);
  }
  return out;
}
