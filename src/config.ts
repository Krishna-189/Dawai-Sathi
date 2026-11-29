export type AppMode = 'demo' | 'real';

export function getAppMode(): AppMode {
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    if (params.get('mode') === 'real') {
      return 'real';
    }
  }
  return 'demo';
}

export const TIMINGS = {
  demo: {
    askGapMs: 15_000,
    resolveToNextMs: 5_000,
    listenWindowMs: 8_000,
    maxAsks: 3,
  },
  real: {
    askGapMs: 10 * 60_000,
    resolveToNextMs: 5_000,
    listenWindowMs: 8_000,
    maxAsks: 3,
  },
} as const;

export const COLORS = {
  bgTop: '#0B3B3A',
  bgBottom: '#06201F',
  screen: '#FFF7E8',
  teal: '#0B5D57',
  tealDark: '#074A46',
  marigold: '#F59E0B',
  marigoldSoft: '#FEF0C7',
  success: '#16A34A',
  successBg: '#DDF3E4',
  alert: '#EA580C',
  alertBg: '#FDE3D8',
  greyChip: '#E8E5DF',
  ink: '#1F1B16',
  muted: '#6B6358',
} as const;
