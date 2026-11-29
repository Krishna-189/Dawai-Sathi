import { formatTime12h, SCREEN_TEXTS } from '../core/texts';
import type { Dose } from '../store/types';
import { Card } from './Card';
import { Chip } from './Chip';

interface DoseListProps {
  doses: Dose[];
}

export function DoseList({ doses }: DoseListProps) {
  return (
    <section aria-label={SCREEN_TEXTS.listTitle} className="mt-4">
      <h2 className="text-[20px] font-bold text-ink mb-2.5">
        {SCREEN_TEXTS.listTitle}
      </h2>

      {doses.length === 0 ? (
        <Card className="text-[20px] text-ink-muted">
          Aaj koi reminder set nahi hai.
        </Card>
      ) : (
        <div className="space-y-2.5">
          {doses.map((dose) => {
            const chip =
              dose.status === 'taken' ? (
                <Chip variant="taken">{SCREEN_TEXTS.chipTaken}</Chip>
              ) : dose.status === 'unconfirmed' ? (
                <Chip variant="unconfirmed">{SCREEN_TEXTS.chipUnconfirmed}</Chip>
              ) : (
                <Chip variant="pending">{SCREEN_TEXTS.chipPending}</Chip>
              );

            return (
              <Card
                key={dose.id}
                className="p-4 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <div className="text-[20px] font-bold text-ink truncate leading-snug">
                    {dose.medicineName}
                  </div>
                  <div className="text-base text-ink-muted font-medium">
                    {dose.period} · {formatTime12h(dose.time)}
                  </div>
                </div>
                {chip}
              </Card>
            );
          })}
        </div>
      )}
    </section>
  );
}
