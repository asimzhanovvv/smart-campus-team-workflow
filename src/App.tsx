import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Building2,
  CheckCircle2,
  Clock,
  CalendarClock,
  Info,
  Layers,
  Sparkles,
} from 'lucide-react';
import { rooms, bookings } from '@/data';
import { checkAvailability, formatTime, timeToMinutes } from '@/lib/validation';
import { exceedsMaxDuration, startsAtOrBeforeNow } from '@/lib/bookingRules';
import { RoomCard } from '@/components/RoomCard';
import { Timeline } from '@/components/Timeline';
import type { CheckResult } from '@/types';
import { deriveReasonCodes } from '@/lib/explain/reasonCodes';
import { MockExplainAdapter, type SimulationMode } from '@/lib/explain/adapter';
import { explainAvailability, type ExplainResult } from '@/lib/explain/service';
import { P12Checker } from '@/components/P12Checker';

type Tab = 'p12' | 'original';

export default function App() {
  const [tab, setTab] = useState<Tab>('p12');
  const [selectedRoomId, setSelectedRoomId] = useState(rooms[0].id);
  const [currentTimeStr, setCurrentTimeStr] = useState('08:00');
  const [startStr, setStartStr] = useState('10:00');
  const [endStr, setEndStr] = useState('11:00');

  const [question, setQuestion] = useState('');
  const [testMode, setTestMode] = useState<SimulationMode>('normal');
  const [explainState, setExplainState] = useState<{ loading: boolean; result: ExplainResult | null }>({
    loading: false,
    result: null,
  });
  const explainSeq = useRef(0);

  const selectedRoom = rooms.find((r) => r.id === selectedRoomId)!;
  const roomBookings = useMemo(
    () => bookings.filter((b) => b.roomId === selectedRoomId),
    [selectedRoomId],
  );

  const currentTime = timeToMinutes(currentTimeStr);
  const start = timeToMinutes(startStr);
  const end = timeToMinutes(endStr);
  const endProvided = endStr.trim() !== '';
  const endInvalid = endProvided && end === null;

  const result: CheckResult | null = useMemo(() => {
    if (currentTime === null) {
      return {
        status: 'unavailable',
        reasons: ['Current time must be HH:MM between 00:00 and 23:59.'],
      };
    }
    if (endInvalid) {
      return {
        status: 'unavailable',
        reasons: ['End time must be HH:MM between 00:00 and 24:00.'],
      };
    }
    if (start === null || end === null) return null;
    return checkAvailability(selectedRoom, roomBookings, start, end, currentTime);
  }, [selectedRoom, roomBookings, start, end, currentTime, endInvalid]);

  const candidate =
    start !== null && end !== null && start < end ? { start, end } : null;
  const candidateAvailable =
    result?.status === 'available' ? true : result?.status === 'unavailable' ? false : null;

  const duration = start !== null && end !== null ? end - start : 0;
  const tooLong = start !== null && end !== null ? exceedsMaxDuration(start, end) : false;
  const startsInPast = start !== null && currentTime !== null && startsAtOrBeforeNow(start, currentTime);

  // Clear any explanation when inputs or the selected room change.
  // Bump the sequence so any in-flight response is ignored (review F1).
  useEffect(() => {
    explainSeq.current += 1;
    setExplainState({ loading: false, result: null });
  }, [selectedRoomId, currentTimeStr, startStr, endStr]);

  function useRealNow() {
    const now = new Date();
    setCurrentTimeStr(formatTime(now.getHours() * 60 + now.getMinutes()));
  }

  async function handleExplain() {
    if (!result) return;
    if (currentTime === null || start === null || end === null) return;
    const seq = ++explainSeq.current;
    setExplainState({ loading: true, result: null });
    const isAvailable = result.status === 'available';
    const codes = deriveReasonCodes(selectedRoom, roomBookings, start, end, currentTime);
    const adapter = new MockExplainAdapter(testMode, 50);
    const res = await explainAvailability(
      {
        roomLabel: selectedRoom.name,
        start: formatTime(start),
        end: formatTime(end),
        isAvailable,
        reasonCodes: codes,
        ...(question.trim() !== '' ? { question: question.trim() } : {}),
      },
      adapter,
      { timeoutMs: 3000 },
    );
    if (seq !== explainSeq.current) return; // a newer request superseded this one
    setExplainState({ loading: false, result: res });
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-white to-emerald-50/40 text-slate-900">
      {/* Header */}
      <header className="border-b border-slate-200/70 bg-white/80 backdrop-blur-sm">
        <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-4 sm:px-6">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-600 text-white shadow-sm">
            <Building2 className="h-5 w-5" />
          </div>
          <div className="flex-1">
            <h1 className="text-lg font-bold leading-tight sm:text-xl">Smart Campus</h1>
            <p className="text-xs text-slate-500 sm:text-sm">Room Availability Checker</p>
          </div>
          {/* Tab switch */}
          <div className="flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
            <button
              type="button"
              onClick={() => setTab('p12')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition sm:text-sm ${
                tab === 'p12' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              Practice 12 checker
            </button>
            <button
              type="button"
              onClick={() => setTab('original')}
              className={`rounded-md px-3 py-1.5 text-xs font-semibold transition sm:text-sm ${
                tab === 'original' ? 'bg-white text-emerald-700 shadow-sm' : 'text-slate-500 hover:text-slate-700'
              }`}
            >
              Original checker
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        {tab === 'p12' ? (
          <P12Checker />
        ) : (
        <div className="grid gap-6 lg:grid-cols-[340px_1fr]">
          {/* Room list */}
          <section className="flex flex-col gap-3">
            <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
              <Layers className="h-4 w-4 text-emerald-600" />
              Select a room
            </div>
            <div className="flex flex-col gap-3 lg:max-h-[calc(100vh-220px)] lg:overflow-y-auto lg:pr-1">
              {rooms.map((room) => (
                <RoomCard
                  key={room.id}
                  room={room}
                  selected={room.id === selectedRoomId}
                  onSelect={setSelectedRoomId}
                />
              ))}
            </div>
          </section>

          {/* Detail / form */}
          <section className="flex flex-col gap-6">
            {/* Time inputs */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                <CalendarClock className="h-4 w-4 text-emerald-600" />
                Request details
              </div>

              <div className="mt-4 grid gap-4 sm:grid-cols-3">
                <label className="flex flex-col gap-1.5">
                  <span className="flex items-center gap-1 text-xs font-medium text-slate-600">
                    <Clock className="h-3.5 w-3.5" /> Current time
                  </span>
                  <div className="flex gap-2">
                    <input
                      type="time"
                      value={currentTimeStr}
                      onChange={(e) => setCurrentTimeStr(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
                    />
                    <button
                      type="button"
                      onClick={useRealNow}
                      className="shrink-0 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-medium text-slate-600 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700"
                    >
                      Now
                    </button>
                  </div>
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="text-xs font-medium text-slate-600">Start time</span>
                  <input
                    type="time"
                    value={startStr}
                    onChange={(e) => setStartStr(e.target.value)}
                    className={`w-full rounded-lg border px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 ${
                      startsInPast
                        ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-200'
                        : 'border-slate-300 focus:border-emerald-500 focus:ring-emerald-200'
                    }`}
                  />
                </label>

                <label className="flex flex-col gap-1.5">
                  <span className="text-xs font-medium text-slate-600">End time (24:00 allowed)</span>
                  <input
                    type="text"
                    inputMode="numeric"
                    placeholder="HH:MM"
                    pattern="\d{2}:\d{2}"
                    maxLength={5}
                    value={endStr}
                    onChange={(e) => setEndStr(e.target.value)}
                    className={`w-full rounded-lg border px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 ${
                      endInvalid || tooLong
                        ? 'border-rose-400 focus:border-rose-500 focus:ring-rose-200'
                        : 'border-slate-300 focus:border-emerald-500 focus:ring-emerald-200'
                    }`}
                  />
                </label>
              </div>

              {/* inline hints */}
              <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                {!endInvalid && (
                <span>
                  Duration:{' '}
                  <span className={tooLong ? 'font-semibold text-rose-600' : 'font-medium text-slate-700'}>
                    {duration} min
                  </span>{' '}
                  (max 120)
                </span>
                )}
                {startsInPast && (
                  <span className="font-medium text-rose-600">Start is at or before current time.</span>
                )}
              </div>

              {/* Result banner — inside the form card so it's visible right below the inputs on mobile */}
              <ResultBanner result={result} hasTimes={start !== null && (end !== null || endProvided)} />

              {/* Explain availability — optional, mock-only. The checker remains authoritative. */}
              <ExplainControls
                disabled={result === null}
                question={question}
                onQuestionChange={setQuestion}
                testMode={testMode}
                onTestModeChange={setTestMode}
                onExplain={handleExplain}
                loading={explainState.loading}
                result={explainState.result}
                confirmedAvailable={result?.status === 'available' ? true : result?.status === 'unavailable' ? false : null}
              />
            </div>

            {/* Timeline */}
            <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                  <Layers className="h-4 w-4 text-emerald-600" />
                  {selectedRoom.name} — today's schedule
                </div>
                <div className="flex flex-wrap items-center gap-3 text-[11px] text-slate-500">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm bg-emerald-400/90" /> Booked
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-2.5 rounded-sm border-2 border-dashed border-emerald-600 bg-emerald-300/40" /> Your request
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-2.5 w-0.5 bg-slate-900/70" /> Now
                  </span>
                </div>
              </div>

              <div className="mt-4">
                <Timeline
                  bookings={roomBookings}
                  candidate={candidate}
                  currentTime={currentTime ?? -1}
                  candidateAvailable={candidateAvailable}
                />
              </div>

              {roomBookings.length === 0 && (
                <p className="mt-3 text-xs text-slate-400">No existing bookings for this room.</p>
              )}
            </div>

            <p className="flex items-start gap-1.5 text-xs text-slate-400">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              Fictional sample data for demonstration. Checking availability does not create or
              modify any booking.
            </p>
          </section>
        </div>
        )}
      </main>
    </div>
  );
}

function ResultBanner({
  result,
  hasTimes,
}: {
  result: CheckResult | null;
  hasTimes: boolean;
}) {
  if (!hasTimes) {
    return (
      <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 text-sm text-slate-500">
        Enter a start and end time to check availability.
      </div>
    );
  }

  if (result === null) {
    return null;
  }

  if (result.status === 'available') {
    return (
      <div className="flex items-start gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 p-5">
        <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
        <div>
          <p className="font-semibold text-emerald-900">Available</p>
          <p className="mt-0.5 text-sm text-emerald-700">
            This room can be booked for the selected interval. No conflicts found.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 p-5">
      <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
      <div className="min-w-0">
        <p className="font-semibold text-rose-900">Unavailable</p>
        <ul className="mt-1.5 space-y-1 text-sm text-rose-700">
          {result.reasons.map((reason, i) => (
            <li key={i} className="flex gap-2">
              <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-rose-500" />
              <span>{reason}</span>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}

function ExplainControls({
  disabled,
  question,
  onQuestionChange,
  testMode,
  onTestModeChange,
  onExplain,
  loading,
  result,
  confirmedAvailable,
}: {
  disabled: boolean;
  question: string;
  onQuestionChange: (v: string) => void;
  testMode: SimulationMode;
  onTestModeChange: (m: SimulationMode) => void;
  onExplain: () => void;
  loading: boolean;
  result: ExplainResult | null;
  confirmedAvailable: boolean | null;
}) {
  const statusLabel =
    confirmedAvailable === true ? 'Available' : confirmedAvailable === false ? 'Unavailable' : null;

  return (
    <div className="mt-4 rounded-2xl border border-slate-200 bg-slate-50/60 p-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-700">
          <Sparkles className="h-4 w-4 text-emerald-600" />
          Explain availability
        </div>
        <label className="flex items-center gap-1.5 text-[11px] font-medium text-slate-500">
          Test mode (mock only)
          <select
            value={testMode}
            onChange={(e) => onTestModeChange(e.target.value as SimulationMode)}
            className="rounded-md border border-slate-300 bg-white px-2 py-1 text-xs text-slate-700 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
          >
            <option value="normal">normal</option>
            <option value="slow">slow</option>
            <option value="error">error</option>
            <option value="no-key">no-key</option>
            <option value="bad-output">bad-output</option>
          </select>
        </label>
      </div>

      <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-end">
        <label className="flex flex-1 flex-col gap-1.5">
          <span className="text-xs font-medium text-slate-600">Your question (optional)</span>
          <input
            type="text"
            maxLength={200}
            placeholder="e.g. Why can't I book this slot?"
            value={question}
            onChange={(e) => onQuestionChange(e.target.value)}
            className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-emerald-500 focus:outline-none focus:ring-2 focus:ring-emerald-200"
          />
        </label>
        <button
          type="button"
          onClick={onExplain}
          disabled={disabled || loading}
          className="shrink-0 rounded-lg border border-emerald-300 bg-emerald-50 px-4 py-2 text-sm font-medium text-emerald-700 transition hover:border-emerald-400 hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {loading ? 'Explaining…' : 'Explain availability'}
        </button>
      </div>

      {loading && (
        <div className="mt-3 flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-3 text-sm text-slate-500">
          <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-emerald-500 border-t-transparent" />
          Generating explanation…
        </div>
      )}

      {!loading && result && (
        <div className="mt-3 rounded-xl border border-amber-200 bg-amber-50/70 p-3">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-amber-700">
            AI-generated explanation (mock adapter) — not a booking decision
          </p>
          {statusLabel && (
            <p className="mt-1 text-xs font-medium text-slate-600">
              Confirmed status: {statusLabel}
            </p>
          )}
          {result.ok ? (
            <p className="mt-1.5 text-sm text-slate-800">{result.explanation}</p>
          ) : (
            <p className="mt-1.5 text-sm text-slate-700">
              {result.fallback}
              <span className="mt-1 block text-[11px] text-slate-400">({result.error})</span>
            </p>
          )}
        </div>
      )}
    </div>
  );
}
