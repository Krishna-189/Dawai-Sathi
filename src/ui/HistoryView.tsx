import type { DayHistory } from '../store/types';
import { Card } from './Card';

interface HistoryViewProps {
  historyDays: DayHistory[];
}

export function HistoryView({ historyDays }: HistoryViewProps) {
  let totalDoses = 0;
  let takenDoses = 0;
  for (const day of historyDays) {
    for (const status of day.doses) {
      totalDoses += 1;
      if (status === 'taken') takenDoses += 1;
    }
  }

  return (
    <div className="space-y-3 pt-1">
      <div className="rounded-card bg-teal text-white p-5 shadow-sm">
        <div className="text-base text-white/80 font-semibold">7 din ka hisaab</div>
        <div className="text-2xl font-bold mt-1">
          Is hafte: {totalDoses} mein se {takenDoses} li
        </div>
      </div>

      <div className="space-y-2">
        {historyDays.map((day) => (
          <Card
            key={day.dateLabel}
            className="py-3.5 px-4 flex items-center justify-between gap-3"
          >
            <span className="text-[20px] font-semibold text-ink">
              {day.dateLabel}
            </span>

            <div className="flex items-center gap-2">
              {day.doses.length === 0 ? (
                <span className="text-sm text-ink-muted font-medium">Baaki</span>
              ) : (
                day.doses.map((status, idx) => {
                  const color =
                    status === 'taken'
                      ? 'bg-success'
                      : status === 'unconfirmed'
                        ? 'bg-alert'
                        : 'bg-chip-grey';
                  const title =
                    status === 'taken'
                      ? 'Le li'
                      : status === 'unconfirmed'
                        ? 'Confirm nahi'
                        : 'Baaki';
                  return (
                    <span
                      key={idx}
                      title={title}
                      aria-label={title}
                      className={`w-4 h-4 rounded-full inline-block ${color}`}
                    />
                  );
                })
              )}
            </div>
          </Card>
        ))}
      </div>

      <div className="flex items-center justify-center gap-4 pt-1 text-sm font-semibold text-ink-muted">
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-success inline-block" /> Li
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-alert inline-block" /> Nahi li
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="w-3 h-3 rounded-full bg-chip-grey inline-block" /> Baaki
        </span>
      </div>
    </div>
  );
}
