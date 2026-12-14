import React, { useMemo, useState } from 'react';
import {
  Calendar,
  CheckCircle2,
  Clock,
  Coins,
  Star,
  User,
  XCircle,
} from 'lucide-react';
import {
  formatDateTime,
  formatRelativeTime,
  getCancellationPreview,
  getMemberById,
} from '../engine/skillSwapEngine.js';

const STATUS_STYLES = {
  Booked:
    'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800',
  Completed:
    'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
  Cancelled:
    'bg-slate-100 text-slate-600 border-slate-200 dark:bg-slate-800 dark:text-slate-400 dark:border-slate-700',
};

export default function MySessions({
  state,
  activeMember,
  onCancelSession,
  onRateSession,
  onGoToMarketplace,
}) {
  const [statusFilter, setStatusFilter] = useState('All');
  const [pendingRatings, setPendingRatings] = useState({});

  const nowMs = Date.now();

  const mySessions = useMemo(() => {
    return state.sessions
      .filter((s) => s.learnerId === activeMember.id)
      .slice()
      .sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime());
  }, [state.sessions, activeMember.id]);

  const filteredSessions = useMemo(() => {
    if (statusFilter === 'All') return mySessions;
    return mySessions.filter((s) => s.status === statusFilter);
  }, [mySessions, statusFilter]);

  const counts = useMemo(() => {
    return {
      All: mySessions.length,
      Booked: mySessions.filter((s) => s.status === 'Booked').length,
      Completed: mySessions.filter((s) => s.status === 'Completed').length,
      Cancelled: mySessions.filter((s) => s.status === 'Cancelled').length,
    };
  }, [mySessions]);

  function handleSelectStar(sessionId, stars) {
    setPendingRatings((prev) => ({ ...prev, [sessionId]: stars }));
  }

  function handleSubmitRating(sessionId) {
    const stars = pendingRatings[sessionId] || 5;
    const result = onRateSession(sessionId, stars);
    if (result?.ok) {
      setPendingRatings((prev) => {
        const next = { ...prev };
        delete next[sessionId];
        return next;
      });
    }
  }

  return (
    <div className="space-y-6">
      {/* Header & Status Filters */}
      <section className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-xl font-bold text-slate-900 dark:text-white">
            My Sessions
          </h2>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Active bookings: <strong>{counts.Booked}/3</strong> · Cancel ≥ 2h before start for 100% refund, or &lt; 2h for 50% rounded down.
          </p>
        </div>

        <div className="flex flex-wrap gap-1.5">
          {['All', 'Booked', 'Completed', 'Cancelled'].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                statusFilter === tab
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700'
              }`}
            >
              {tab} ({counts[tab]})
            </button>
          ))}
        </div>
      </section>

      {/* Sessions List */}
      {filteredSessions.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
          <p className="text-base font-semibold text-slate-700 dark:text-slate-200">
            No {statusFilter === 'All' ? '' : statusFilter.toLowerCase()} sessions found for {activeMember.name}.
          </p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Head to the Skill Marketplace to book a mentoring session.
          </p>
          <button
            type="button"
            onClick={onGoToMarketplace}
            className="mt-4 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white hover:bg-indigo-700"
          >
            Browse Marketplace
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filteredSessions.map((session) => {
            const mentor = getMemberById(state, session.mentorId);
            const preview =
              session.status === 'Booked' ? getCancellationPreview(session, nowMs) : null;
            const selectedStars = pendingRatings[session.id] || 5;

            return (
              <article
                key={session.id}
                className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900"
              >
                <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
                  {/* Left Details */}
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="rounded-lg bg-slate-100 px-2 py-0.5 font-mono text-xs font-bold text-slate-700 dark:bg-slate-800 dark:text-slate-200">
                        {session.id}
                      </span>
                      <span
                        className={`rounded-full border px-2.5 py-0.5 text-xs font-bold ${
                          STATUS_STYLES[session.status] || STATUS_STYLES.Booked
                        }`}
                      >
                        {session.status}
                      </span>
                      <span className="text-xs font-medium text-slate-500 dark:text-slate-400">
                        {session.category}
                      </span>
                    </div>

                    <h3 className="text-base font-bold text-slate-900 dark:text-white">
                      {session.skillTitle}
                    </h3>

                    <div className="flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                      <span className="flex items-center gap-1.5">
                        <User className="h-3.5 w-3.5 text-slate-400" />
                        Mentor: <strong>{mentor.fullName}</strong>
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Calendar className="h-3.5 w-3.5 text-indigo-500" />
                        {formatDateTime(session.startTime)}{' '}
                        <span className="text-slate-400">
                          ({formatRelativeTime(session.startTime, nowMs)})
                        </span>
                      </span>
                      <span className="flex items-center gap-1.5">
                        <Clock className="h-3.5 w-3.5 text-slate-400" />
                        {session.duration} min
                      </span>
                      <span className="flex items-center gap-1.5 font-semibold text-amber-700 dark:text-amber-400">
                        <Coins className="h-3.5 w-3.5" />
                        Paid: {session.cost} credit{session.cost === 1 ? '' : 's'}
                      </span>
                    </div>
                  </div>

                  {/* Right Actions */}
                  <div className="flex flex-wrap items-center gap-3 border-t border-slate-100 pt-3 lg:border-t-0 lg:pt-0 dark:border-slate-800">
                    {session.status === 'Booked' && preview && (
                      <div className="flex flex-col items-start gap-1.5 lg:items-end">
                        <button
                          type="button"
                          onClick={() => onCancelSession(session.id)}
                          className="inline-flex items-center gap-1.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 dark:border-rose-800/80 dark:bg-rose-950/60 dark:text-rose-300 dark:hover:bg-rose-900/60"
                        >
                          <XCircle className="h-4 w-4" />
                          <span>
                            Cancel ({preview.refundPercentage}% refund: +{preview.refundAmount} cr)
                          </span>
                        </button>
                        <span className="text-[11px] text-slate-500 dark:text-slate-400">
                          {preview.isFullRefund
                            ? '≥ 2 hours before start: 100% refund'
                            : '< 2 hours before start: 50% refund (rounded down)'}
                        </span>
                      </div>
                    )}

                    {session.status === 'Cancelled' && (
                      <div className="rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                        Refunded:{' '}
                        <strong className="font-mono text-amber-700 dark:text-amber-400">
                          +{session.refundAmount ?? 0} cr
                        </strong>
                      </div>
                    )}

                    {session.status === 'Completed' && (
                      <div className="flex flex-col items-start gap-2 lg:items-end">
                        {session.rating !== null && session.rating !== undefined ? (
                          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-semibold text-emerald-800 dark:border-emerald-800/70 dark:bg-emerald-950/50 dark:text-emerald-300">
                            <CheckCircle2 className="h-4 w-4" />
                            <span>Rated {session.rating}/5</span>
                            <div className="flex items-center gap-0.5">
                              {[1, 2, 3, 4, 5].map((star) => (
                                <Star
                                  key={star}
                                  className={`h-3.5 w-3.5 ${
                                    star <= session.rating
                                      ? 'fill-amber-400 text-amber-400'
                                      : 'text-slate-300 dark:text-slate-600'
                                  }`}
                                />
                              ))}
                            </div>
                          </div>
                        ) : (
                          <div className="flex flex-wrap items-center gap-2 rounded-xl border border-amber-200 bg-amber-50/70 p-2 dark:border-amber-800/60 dark:bg-amber-950/30">
                            <span className="text-xs font-semibold text-slate-700 dark:text-slate-200">
                              Rate Mentor:
                            </span>
                            <div className="flex items-center gap-1" role="group" aria-label="Star rating">
                              {[1, 2, 3, 4, 5].map((star) => (
                                <button
                                  key={star}
                                  type="button"
                                  onClick={() => handleSelectStar(session.id, star)}
                                  aria-label={`Select ${star} star${star === 1 ? '' : 's'}`}
                                  className="p-0.5 transition hover:scale-110"
                                >
                                  <Star
                                    className={`h-4 w-4 ${
                                      star <= selectedStars
                                        ? 'fill-amber-400 text-amber-400'
                                        : 'text-slate-300 dark:text-slate-600'
                                    }`}
                                  />
                                </button>
                              ))}
                            </div>
                            <button
                              type="button"
                              onClick={() => handleSubmitRating(session.id)}
                              className="rounded-lg bg-indigo-600 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-indigo-700"
                            >
                              Submit ({selectedStars}★)
                            </button>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
