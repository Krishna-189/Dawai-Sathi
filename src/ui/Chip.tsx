import type { ReactNode } from 'react';

export type ChipVariant = 'taken' | 'unconfirmed' | 'pending' | 'grey' | 'tag';

const VARIANT_CLASSES: Record<ChipVariant, string> = {
  taken: 'bg-success-bg text-success',
  unconfirmed: 'bg-alert-bg text-alert',
  pending: 'bg-marigold-soft text-ink',
  grey: 'bg-chip-grey text-ink-muted',
  tag: 'bg-marigold-soft text-ink text-xs tracking-wide uppercase',
};

interface ChipProps {
  variant: ChipVariant;
  children: ReactNode;
  className?: string;
}

export function Chip({ variant, children, className = '' }: ChipProps) {
  return (
    <span
      className={`inline-flex items-center justify-center rounded-full px-3.5 py-1 text-sm font-semibold whitespace-nowrap shrink-0 ${VARIANT_CLASSES[variant]} ${className}`}
    >
      {children}
    </span>
  );
}
