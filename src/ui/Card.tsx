import type { ReactNode } from 'react';

interface CardProps {
  children: ReactNode;
  className?: string;
}

export function Card({ children, className = '' }: CardProps) {
  return (
    <div
      className={`rounded-card bg-white/95 border border-ink/5 shadow-sm p-5 ${className}`}
    >
      {children}
    </div>
  );
}
