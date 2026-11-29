import type { ReactNode } from 'react';

interface PhoneProps {
  label: string;
  avatarInitial: string;
  headerTitle: string;
  onAvatarClick: () => void;
  navBar?: ReactNode;
  headerAction?: ReactNode;
  children: ReactNode;
}

export function Phone({
  label,
  avatarInitial,
  headerTitle,
  onAvatarClick,
  navBar,
  headerAction,
  children,
}: PhoneProps) {
  return (
    <div className="flex flex-col items-center gap-2.5">
      <div className="text-sm font-semibold tracking-wide text-white/90">
        {label}
      </div>
      <div className="phone-scale-wrap relative shrink-0">
        <div className="phone-frame-scaled rounded-phone bg-screen text-ink border-[6px] border-ink shadow-2xl flex flex-col overflow-hidden relative">
          {/* Top bezel camera dot */}
          <div className="pt-2.5 pb-1 flex justify-center shrink-0">
            <div className="w-3 h-3 rounded-full bg-ink/85" />
          </div>

          {/* Top app bar: circular avatar + greeting/status */}
          <header className="px-5 py-2.5 flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={onAvatarClick}
                aria-label="Profile kholein"
                className="w-11 h-11 rounded-full bg-teal text-white font-bold text-xl flex items-center justify-center shrink-0 shadow-sm hover:bg-teal-dark transition-colors"
              >
                {avatarInitial.slice(0, 1).toUpperCase()}
              </button>
              <span className="text-[20px] font-bold text-ink truncate leading-tight">
                {headerTitle}
              </span>
            </div>
            {headerAction ? <div className="shrink-0">{headerAction}</div> : null}
          </header>

          {/* Main scrollable body */}
          <main className="flex-1 overflow-y-auto phone-scroll px-5 pb-4 flex flex-col">
            {children}
          </main>

          {/* Optional bottom nav */}
          {navBar ? <div className="px-4 pb-4 pt-2 shrink-0">{navBar}</div> : null}
        </div>
      </div>
    </div>
  );
}
