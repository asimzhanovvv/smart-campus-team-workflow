import { Lock, MapPin, Users } from 'lucide-react';
import type { Room } from '@/types';

type Props = {
  room: Room;
  selected: boolean;
  onSelect: (id: string) => void;
};

export function RoomCard({ room, selected, onSelect }: Props) {
  const base =
    'group w-full text-left rounded-2xl border p-4 transition-all duration-200 focus:outline-none focus-visible:ring-2 focus-visible:ring-emerald-500 focus-visible:ring-offset-2';

  const tone = room.blocked
    ? selected
      ? 'border-rose-300 bg-rose-50/70 ring-1 ring-rose-200'
      : 'border-slate-200 bg-slate-50/70 hover:border-rose-200 hover:bg-rose-50/40'
    : selected
      ? 'border-emerald-400 bg-emerald-50 ring-1 ring-emerald-300 shadow-sm'
      : 'border-slate-200 bg-white hover:border-emerald-300 hover:shadow-sm';

  return (
    <button type="button" onClick={() => onSelect(room.id)} aria-pressed={selected} className={`${base} ${tone}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <h3 className="truncate text-base font-semibold text-slate-900">{room.name}</h3>
            {room.blocked && (
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-medium text-rose-700">
                <Lock className="h-3 w-3" /> Blocked
              </span>
            )}
          </div>
          <p className="mt-1 flex items-center gap-1 text-sm text-slate-500">
            <MapPin className="h-3.5 w-3.5 shrink-0" />
            <span className="truncate">{room.building}</span>
          </p>
        </div>
        <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-600">
          <Users className="h-3.5 w-3.5" /> {room.capacity}
        </span>
      </div>
      {room.blocked && room.blockedReason && (
        <p className="mt-2 text-xs font-medium text-rose-600">{room.blockedReason}</p>
      )}
    </button>
  );
}
