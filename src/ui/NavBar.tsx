import { SCREEN_TEXTS } from '../core/texts';
import type { TabName } from '../store/types';
import { Calendar, Mic, MicOff, Pill } from './Icons';

interface NavBarProps {
  activeTab: TabName;
  onSelectTab: (tab: TabName) => void;
  isVoiceActive: boolean;
  isListening: boolean;
  onMicClick: () => void;
}

export function NavBar({
  activeTab,
  onSelectTab,
  isVoiceActive,
  isListening,
  onMicClick,
}: NavBarProps) {
  return (
    <nav
      aria-label="Phone navigation"
      className="relative rounded-full bg-white/85 backdrop-blur-md border border-ink/10 shadow-lg px-4 py-2 flex items-center justify-between"
    >
      {/* Left: Dawai */}
      <button
        type="button"
        onClick={() => onSelectTab('dawai')}
        className={`flex flex-col items-center justify-center min-w-[68px] min-h-[56px] rounded-full px-3 transition-colors ${
          activeTab === 'dawai'
            ? 'text-teal font-bold'
            : 'text-ink-muted hover:text-ink font-semibold'
        }`}
      >
        <Pill className="w-6 h-6" />
        <span className="text-sm leading-tight mt-0.5">{SCREEN_TEXTS.navDawai}</span>
      </button>

      {/* Center: Large round marigold mic button (~80px), label inside nav bar area */}
      <div className="flex flex-col items-center -mt-6">
        <button
          type="button"
          onClick={onMicClick}
          disabled={!isVoiceActive}
          aria-label={isVoiceActive ? SCREEN_TEXTS.navBolein : SCREEN_TEXTS.navMuted}
          className={`w-[78px] h-[78px] rounded-full flex flex-col items-center justify-center transition-all border-4 border-screen ${
            isVoiceActive
              ? isListening
                ? 'bg-alert text-white shadow-[0_0_0_6px_rgba(245,158,11,0.35)] scale-105'
                : 'bg-marigold text-ink shadow-[0_8px_20px_rgba(245,158,11,0.45)] hover:brightness-95 active:scale-95'
              : 'bg-chip-grey text-ink-muted opacity-55 cursor-not-allowed shadow-none'
          }`}
        >
          {isVoiceActive ? (
            <Mic className="w-7 h-7" />
          ) : (
            <MicOff className="w-6 h-6" />
          )}
          <span className="text-[11px] font-bold leading-none mt-1 px-1 whitespace-nowrap">
            {isVoiceActive ? SCREEN_TEXTS.navBolein : SCREEN_TEXTS.navMuted}
          </span>
        </button>
      </div>

      {/* Right: History */}
      <button
        type="button"
        onClick={() => onSelectTab('history')}
        className={`flex flex-col items-center justify-center min-w-[68px] min-h-[56px] rounded-full px-3 transition-colors ${
          activeTab === 'history'
            ? 'text-teal font-bold'
            : 'text-ink-muted hover:text-ink font-semibold'
        }`}
      >
        <Calendar className="w-6 h-6" />
        <span className="text-sm leading-tight mt-0.5">{SCREEN_TEXTS.navHistory}</span>
      </button>
    </nav>
  );
}
