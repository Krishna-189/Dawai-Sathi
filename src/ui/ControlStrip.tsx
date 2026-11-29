import type { VoiceSide } from '../store/types';
import { RotateCcw } from './Icons';

interface ControlStripProps {
  activeVoice: VoiceSide;
  onToggleVoice: (side: VoiceSide) => void;
  onReset: () => void;
}

export function ControlStrip({
  activeVoice,
  onToggleVoice,
  onReset,
}: ControlStripProps) {
  return (
    <div className="w-full flex items-center justify-between gap-4 pt-3 border-t border-white/15">
      <button
        type="button"
        onClick={onReset}
        className="inline-flex items-center gap-2 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 text-white px-5 min-h-[48px] text-base font-semibold transition-colors"
      >
        <span>Reset</span>
        <RotateCcw className="w-4 h-4" />
      </button>

      <div
        role="group"
        aria-label="Active voice toggle"
        className="inline-flex items-center rounded-full bg-black/25 p-1 border border-white/15"
      >
        <button
          type="button"
          onClick={() => onToggleVoice('patient')}
          className={`rounded-full px-5 min-h-[44px] text-base font-semibold transition-all ${
            activeVoice === 'patient'
              ? 'bg-marigold text-ink shadow-sm'
              : 'text-white/80 hover:text-white'
          }`}
        >
          Patient
        </button>
        <button
          type="button"
          onClick={() => onToggleVoice('family')}
          className={`rounded-full px-5 min-h-[44px] text-base font-semibold transition-all ${
            activeVoice === 'family'
              ? 'bg-marigold text-ink shadow-sm'
              : 'text-white/80 hover:text-white'
          }`}
        >
          Family
        </button>
      </div>

      {/* Spacer for visual balance so Patient | Family stays centered */}
      <div className="w-[100px] hidden sm:block" aria-hidden="true" />
    </div>
  );
}
