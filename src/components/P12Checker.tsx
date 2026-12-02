import { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  Clock,
  Lock,
  Table2,
} from 'lucide-react';
import { checkP12 } from '@/lib/p12/rules';
import {
  P12_BOOKINGS,
  ROOM_NAME,
  BOOKING_DATE,
  type P12Result,
  type ReasonCode,
} from '@/lib/p12/contract';

const REASON_LABEL: Record<ReasonCode, string> = {
  OK: 'Available',
  OVERLAP: 'Overlap',
  ROOM_BLOCKED: 'Room blocked',
  START_NOT_FUTURE: 'Start not in future',
  INVALID_DURATION: 'Invalid duration',
  INVALID_START: 'Invalid start',
};

function isValidationError(code: ReasonCode): boolean {
  return code === 'INVALID_START' || code === 'START_NOT_FUTURE' || code === 'INVALID_DURATION';
}

function formatTime(d: Date): string {
  const h = String(d.getHours()).padStart(2, '0');
  const m = String(d.getMinutes()).padStart(2, '0');
  return `${h}:${m}`;
}

export function P12Checker() {
  const [start, setStart] = useState('');
  const [durationMinutes, setDurationMinutes] = useState('60');
  const [roomBlocked, setRoomBlocked] = useState(false);
  const [result, setResult] = useState<P12Result | null>(null);

  function handleCheck() {
    const parsed = Number(durationMinutes);
    const r = checkP12({
      start,
      durationMinutes: parsed,
      roomBlocked,
      now: new Date(),
    });
    setResult(r);
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Form card */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
          <CalendarDays className="h-4 w-4 text-emerald-600" />
          Request details
        </div>

        <div className="mt-4 grid gap-4 sm:grid-cols-2">
          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-slate-600">Start date &amp; time</span>
            <input
              type="datetime-local"
              value={start}
              onChange={(e) => setStart(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-medium text-slate-600">Duration (minutes, 1–120)</span>
            <input
              type="number"
              min={1}
              max={120}
              step={1}
              value={durationMinutes}
              onChange={(e) => setDurationMinutes(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
            />
          </label>
        </div>

        <label className="mt-4 flex cursor-pointer items-center gap-3">
          <button
            type="button"
            role="switch"
            aria-checked={roomBlocked}
            onClick={() => setRoomBlocked((v) => !v)}
            className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-emerald-200 ${
              roomBlocked ? 'bg-rose-500' : 'bg-slate-300'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white shadow transition-transform ${
                roomBlocked ? 'translate-x-5' : 'translate-x-0.5'
              }`}
            />
          </button>
          <span className="flex items-center gap-1.5 text-sm font-medium text-slate-700">
            <Lock className="h-3.5 w-3.5 text-slate-400" />
            Room is blocked
          </span>
        </label>

        <button
          type="button"
          onClick={handleCheck}
          className="mt-5 rounded-lg bg-emerald-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-emerald-700 focus:outline-none focus:ring-2 focus:ring-emerald-300"
        >
          Check availability
        </button>

        {result && <ResultPanel result={result} />}
      </div>

      {/* Bookings table */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
          <Table2 className="h-4 w-4 text-emerald-600" />
          Existing bookings — {ROOM_NAME} ({BOOKING_DATE})
        </div>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full min-w-[320px] border-collapse text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <th className="py-2 pr-4">Booking</th>
                <th className="py-2 pr-4">Start</th>
                <th className="py-2 pr-4">End</th>
              </tr>
            </thead>
            <tbody>
              {P12_BOOKINGS.map((b) => (
                <tr key={b.id} className="border-b border-slate-100 last:border-0">
                  <td className="py-2.5 pr-4 font-medium text-slate-800">{b.title}</td>
                  <td className="py-2.5 pr-4 text-slate-600">{formatTime(b.start)}</td>
                  <td className="py-2.5 pr-4 text-slate-600">{formatTime(b.end)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <p className="mt-3 flex items-start gap-1.5 text-xs text-slate-400">
          <Clock className="mt-0.5 h-3.5 w-3.5 shrink-0" />
          Fictional sample data. Checking availability does not create or modify any booking.
        </p>
      </div>
    </div>
  );
}

function ResultPanel({ result }: { result: P12Result }) {
  const validation = isValidationError(result.reasonCode);

  if (result.reasonCode === 'OK') {
    return (
      <div className="mt-4 flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
        <div>
          <p className="font-semibold text-emerald-900">{REASON_LABEL[result.reasonCode]}</p>
          <p className="mt-0.5 text-sm text-emerald-700">{result.message}</p>
        </div>
      </div>
    );
  }

  if (validation) {
    return (
      <div className="mt-4 flex items-start gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-5">
        <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
        <div>
          <p className="font-semibold text-amber-900">
            Input error: {REASON_LABEL[result.reasonCode]}
            <span className="ml-2 rounded bg-amber-200/70 px-1.5 py-0.5 text-[11px] font-mono font-medium text-amber-800">
              {result.reasonCode}
            </span>
          </p>
          <p className="mt-0.5 text-sm text-amber-700">{result.message}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="mt-4 flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-5">
      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
      <div>
        <p className="font-semibold text-rose-900">
          Unavailable: {REASON_LABEL[result.reasonCode]}
          <span className="ml-2 rounded bg-rose-200/70 px-1.5 py-0.5 text-[11px] font-mono font-medium text-rose-800">
            {result.reasonCode}
          </span>
        </p>
        <p className="mt-0.5 text-sm text-rose-700">{result.message}</p>
      </div>
    </div>
  );
}


