import React, { useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Coins,
  Plus,
  PlusCircle,
  Trash2,
  User,
} from 'lucide-react';
import { CATEGORIES, LEVELS } from '../data/seedData.js';
import {
  formatDateTime,
  formatRelativeTime,
  getMemberById,
  getOfferOpenSlots,
  getOfferRatingStats,
} from '../engine/skillSwapEngine.js';

function defaultFutureDatetimeLocal(hoursAhead = 24) {
  const dt = new Date(Date.now() + hoursAhead * 60 * 60 * 1000);
  dt.setMinutes(0, 0, 0);
  const pad = (n) => String(n).padStart(2, '0');
  return `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}T${pad(dt.getHours())}:${pad(dt.getMinutes())}`;
}

const BOOKING_STATUS_STYLES = {
  Booked:
    'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800',
  Completed:
    'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
  Cancelled:
    'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700',
};

export default function MentorDesk({
  state,
  activeMember,
  onCreateOffer,
  onCompleteSession,
  onNotify,
}) {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(CATEGORIES[0]);
  const [level, setLevel] = useState(LEVELS[0]);
  const [duration, setDuration] = useState('30');
  const [cost, setCost] = useState('2');
  const [slotInput, setSlotInput] = useState(() => defaultFutureDatetimeLocal(24));
  const [slotTimes, setSlotTimes] = useState([]);

  const nowMs = Date.now();

  const mentorOffers = useMemo(
    () => state.offers.filter((o) => o.mentorId === activeMember.id),
    [state.offers, activeMember.id]
  );

  // Manage Bookings: sorted ascending by startTime
  const mentorBookings = useMemo(() => {
    return state.sessions
      .filter((s) => s.mentorId === activeMember.id)
      .slice()
      .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
  }, [state.sessions, activeMember.id]);

  function handleAddSlot() {
    if (!slotInput) {
      onNotify('error', 'Please choose a date and time before adding a slot.');
      return;
    }
    const ms = new Date(slotInput).getTime();
    if (Number.isNaN(ms)) {
      onNotify('error', 'Invalid date/time format.');
      return;
    }
    if (ms <= Date.now()) {
      onNotify('error', 'Time slot must be in the future.');
      return;
    }
    if (slotTimes.some((t) => new Date(t).getTime() === ms)) {
      onNotify('error', 'That exact time slot is already added.');
      return;
    }
    setSlotTimes((prev) => [...prev, slotInput]);
  }

  function handleRemoveSlot(idx) {
    setSlotTimes((prev) => prev.filter((_, i) => i !== idx));
  }

  function handleSubmitOffer(e) {
    e.preventDefault();
    const result = onCreateOffer({
      title,
      description,
      category,
      level,
      duration: Number(duration),
      cost: Number(cost),
      slotTimes,
    });
    if (result?.ok) {
      setTitle('');
      setDescription('');
      setCategory(CATEGORIES[0]);
      setLevel(LEVELS[0]);
      setDuration('30');
      setCost('2');
      setSlotTimes([]);
      setSlotInput(defaultFutureDatetimeLocal(24));
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-12">
      {/* Left Column: Create Offer Form */}
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 lg:col-span-5">
        <div className="flex items-center gap-2">
          <PlusCircle className="h-5 w-5 text-indigo-600 dark:text-indigo-400" />
          <h2 className="text-lg font-bold text-slate-900 dark:text-white">
            Create Skill Offer
          </h2>
        </div>
        <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
          Publishing as <strong>{activeMember.fullName}</strong>. Add at least one future time slot.
        </p>

        <form onSubmit={handleSubmitOffer} noValidate className="mt-4 space-y-4">
          <div>
            <label htmlFor="offer-title" className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              Skill Title *
            </label>
            <input
              id="offer-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., TypeScript Generics Deep Dive"
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div>
            <label htmlFor="offer-desc" className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              Short Description
            </label>
            <textarea
              id="offer-desc"
              rows={2}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="What will learners practice or build?"
              className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="offer-category" className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                Category
              </label>
              <select
                id="offer-category"
                value={category}
                onChange={(e) => setCategory(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="offer-level" className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                Level
              </label>
              <select
                id="offer-level"
                value={level}
                onChange={(e) => setLevel(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                {LEVELS.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label htmlFor="offer-duration" className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                Duration
              </label>
              <select
                id="offer-duration"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              >
                <option value="30">30 minutes</option>
                <option value="60">60 minutes</option>
              </select>
            </div>

            <div>
              <label htmlFor="offer-cost" className="block text-xs font-bold text-slate-700 dark:text-slate-300">
                Credit Cost (1–5)
              </label>
              <input
                id="offer-cost"
                type="number"
                min="1"
                max="5"
                step="1"
                value={cost}
                onChange={(e) => setCost(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100"
              />
            </div>
          </div>

          {/* Time Slot Builder */}
          <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-3 dark:border-slate-700 dark:bg-slate-800/50">
            <label htmlFor="offer-slot-input" className="block text-xs font-bold text-slate-700 dark:text-slate-300">
              Future Time Slots *
            </label>
            <div className="mt-1.5 flex gap-2">
              <input
                id="offer-slot-input"
                type="datetime-local"
                value={slotInput}
                onChange={(e) => setSlotInput(e.target.value)}
                className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-900 dark:text-slate-100"
              />
              <button
                type="button"
                onClick={handleAddSlot}
                className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-slate-800 dark:bg-indigo-600 dark:hover:bg-indigo-700"
              >
                <Plus className="h-3.5 w-3.5" />
                Add Slot
              </button>
            </div>

            {slotTimes.length > 0 ? (
              <ul className="mt-2.5 space-y-1.5">
                {slotTimes.map((t, idx) => (
                  <li
                    key={`${t}-${idx}`}
                    className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs dark:border-slate-700 dark:bg-slate-900"
                  >
                    <span className="font-medium text-slate-700 dark:text-slate-200">
                      {formatDateTime(t)}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleRemoveSlot(idx)}
                      aria-label="Remove slot"
                      className="text-slate-400 hover:text-rose-600"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-2 text-[11px] text-slate-500 dark:text-slate-400">
                No slots added yet. Pick a future time and click &ldquo;Add Slot&rdquo;.
              </p>
            )}
          </div>

          <button
            type="submit"
            className="w-full rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700"
          >
            Publish Skill Offer
          </button>
        </form>
      </section>

      {/* Right Column: Manage Bookings & My Offers */}
      <div className="space-y-6 lg:col-span-7">
        {/* Manage Bookings */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-lg font-bold text-slate-900 dark:text-white">
                Manage Bookings ({mentorBookings.length})
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Sorted by start time. Mark a Booked session Completed after its start time passes to receive credits.
              </p>
            </div>
          </div>

          {mentorBookings.length === 0 ? (
            <div className="mt-4 rounded-xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500 dark:border-slate-700 dark:text-slate-400">
              No learners have booked your offers yet.
            </div>
          ) : (
            <div className="mt-4 space-y-3">
              {mentorBookings.map((session) => {
                const learner = getMemberById(state, session.learnerId);
                const startMs = new Date(session.startTime).getTime();
                const hasStarted = nowMs >= startMs;
                const isBooked = session.status === 'Booked';

                return (
                  <article
                    key={session.id}
                    className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50/50 p-4 dark:border-slate-800 dark:bg-slate-800/40 sm:flex-row sm:items-center"
                  >
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded bg-white px-2 py-0.5 font-mono text-xs font-bold text-slate-700 ring-1 ring-slate-200 dark:bg-slate-900 dark:text-slate-200 dark:ring-slate-700">
                          {session.id}
                        </span>
                        <span
                          className={`rounded-full border px-2.5 py-0.5 text-[11px] font-bold ${
                            BOOKING_STATUS_STYLES[session.status] || BOOKING_STATUS_STYLES.Booked
                          }`}
                        >
                          {session.status}
                        </span>
                      </div>

                      <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                        {session.skillTitle}
                      </h3>

                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
                        <span className="flex items-center gap-1">
                          <User className="h-3.5 w-3.5 text-slate-400" />
                          Learner: <strong>{learner.fullName}</strong>
                        </span>
                        <span className="flex items-center gap-1">
                          <Calendar className="h-3.5 w-3.5 text-indigo-500" />
                          {formatDateTime(session.startTime)}{' '}
                          <span className="text-slate-400">
                            ({formatRelativeTime(session.startTime, nowMs)})
                          </span>
                        </span>
                        <span className="flex items-center gap-1 font-semibold text-amber-700 dark:text-amber-400">
                          <Coins className="h-3.5 w-3.5" />
                          +{session.cost} cr
                        </span>
                      </div>
                    </div>

                    <div className="shrink-0">
                      {isBooked ? (
                        <button
                          type="button"
                          onClick={() => onCompleteSession(session.id)}
                          className={`inline-flex items-center gap-1.5 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                            hasStarted
                              ? 'bg-emerald-600 text-white hover:bg-emerald-700'
                              : 'border border-slate-300 bg-white text-slate-600 hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300'
                          }`}
                        >
                          <CheckCircle2 className="h-4 w-4" />
                          <span>
                            {hasStarted ? 'Complete & Earn' : 'Not Started Yet'}
                          </span>
                        </button>
                      ) : session.status === 'Completed' ? (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                          <CheckCircle2 className="h-4 w-4" />
                          Earned +{session.cost} cr
                        </span>
                      ) : (
                        <span className="text-xs font-medium text-slate-400">
                          Cancelled by learner
                        </span>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          )}
        </section>

        {/* Active Mentor's Published Offers */}
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <h3 className="text-base font-bold text-slate-900 dark:text-white">
            Your Published Offers ({mentorOffers.length})
          </h3>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            {mentorOffers.map((offer) => {
              const openCount = getOfferOpenSlots(offer, nowMs).length;
              const stats = getOfferRatingStats(state, offer);
              return (
                <div
                  key={offer.id}
                  className="rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 dark:border-slate-800 dark:bg-slate-800/40"
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-indigo-600 dark:text-indigo-400">
                      {offer.category} · {offer.level}
                    </span>
                    <span className="font-mono font-bold text-amber-700 dark:text-amber-400">
                      {offer.cost} cr
                    </span>
                  </div>
                  <h4 className="mt-1 text-sm font-bold text-slate-900 dark:text-white">
                    {offer.title}
                  </h4>
                  <div className="mt-2 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {offer.duration} min
                    </span>
                    <span>
                      {openCount === 0
                        ? 'Fully Booked (0 open)'
                        : `${openCount} open slot${openCount === 1 ? '' : 's'}`}
                    </span>
                    <span>
                      {stats.count > 0 ? `★ ${stats.average} (${stats.count})` : 'No ratings'}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
