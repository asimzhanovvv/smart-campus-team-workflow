import type { Booking } from '@/types';
import { formatTime } from '@/lib/validation';

type Props = {
  bookings: Booking[];
  candidate: { start: number; end: number } | null;
  currentTime: number;
  candidateAvailable: boolean | null;
};

const TOTAL = 1440;
const HOUR_TICKS = Array.from({ length: 13 }, (_, i) => i * 2); // 0,2,…,24

export function Timeline({ bookings, candidate, currentTime, candidateAvailable }: Props) {
  const pct = (min: number) => `${(min / TOTAL) * 100}%`;

  return (
    <div>
      <div className="relative h-24 overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
        {/* hour gridlines */}
        {HOUR_TICKS.map((h) => (
          <div
            key={h}
            className="absolute top-0 bottom-0 w-px bg-slate-200/70"
            style={{ left: pct(h * 60) }}
          />
        ))}

        {/* existing bookings */}
        {bookings.map((b) => {
          const widthPct = ((b.end - b.start) / TOTAL) * 100;
          return (
            <div
              key={b.id}
              className="absolute top-2 bottom-2 flex items-center justify-center overflow-hidden rounded-md bg-emerald-400/90 px-1 text-[10px] font-medium text-emerald-950 shadow-sm"
              style={{ left: pct(b.start), width: `${widthPct}%` }}
              title={`${b.title} — ${formatTime(b.start)} to ${formatTime(b.end)} (${b.owner})`}
            >
              <span className="truncate">{b.title}</span>
            </div>
          );
        })}

        {/* candidate interval */}
        {candidate && candidate.end > candidate.start && (
          <div
            className={`absolute top-0 bottom-0 flex items-center justify-center overflow-hidden rounded-md border-2 border-dashed px-1 text-[10px] font-semibold ${
              candidateAvailable === false
                ? 'border-rose-500 bg-rose-300/40 text-rose-800'
                : 'border-emerald-600 bg-emerald-300/40 text-emerald-900'
            }`}
            style={{ left: pct(candidate.start), width: `${((candidate.end - candidate.start) / TOTAL) * 100}%` }}
            title={`Your request — ${formatTime(candidate.start)} to ${formatTime(candidate.end)}`}
          >
            <span className="truncate">Your request</span>
          </div>
        )}

        {/* current-time marker */}
        {currentTime >= 0 && currentTime <= TOTAL && (
          <div className="absolute top-0 bottom-0 z-10 w-0.5 bg-slate-900/70" style={{ left: pct(currentTime) }}>
            <span className="absolute -top-0 left-1 -translate-y-full whitespace-nowrap rounded bg-slate-900 px-1.5 py-0.5 text-[9px] font-semibold text-white">
              Now {formatTime(currentTime)}
            </span>
          </div>
        )}
      </div>

      {/* hour labels */}
      <div className="relative mt-1.5 h-4 text-[10px] text-slate-400">
        {HOUR_TICKS.map((h) => (
          <span
            key={h}
            className="absolute -translate-x-1/2 font-medium"
            style={{ left: pct(h * 60) }}
          >
            {String(h).padStart(2, '0')}
          </span>
        ))}
      </div>
    </div>
  );
}
