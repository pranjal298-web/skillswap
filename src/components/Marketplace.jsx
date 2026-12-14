import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  Calendar,
  Clock,
  Coins,
  Filter,
  Search,
  Sparkles,
  Star,
  User,
  X,
} from 'lucide-react';
import { CATEGORIES, LEVELS } from '../data/seedData.js';
import {
  formatDateTime,
  formatRelativeTime,
  getMemberById,
  getOfferOpenSlots,
  getOfferRatingStats,
  getRecommendedOffers,
} from '../engine/skillSwapEngine.js';

const CATEGORY_COLORS = {
  Programming: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800',
  Languages: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
  Music: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
  Design: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800',
  Academics: 'bg-sky-50 text-sky-700 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800',
};

const LEVEL_COLORS = {
  Beginner: 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300',
  Intermediate: 'bg-violet-100 text-violet-700 dark:bg-violet-950/70 dark:text-violet-300',
  Advanced: 'bg-orange-100 text-orange-800 dark:bg-orange-950/70 dark:text-orange-300',
};

export default function Marketplace({ state, activeMember, activeBalance, onBookSlot }) {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [selectedLevel, setSelectedLevel] = useState('All');
  const [sortBy, setSortBy] = useState('default');
  const [bookingOfferId, setBookingOfferId] = useState(null);
  const [selectedSlotId, setSelectedSlotId] = useState('');

  const nowMs = Date.now();

  const recommended = useMemo(
    () => getRecommendedOffers(state, activeMember.id, nowMs),
    [state, activeMember.id, nowMs]
  );

  const filteredOffers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    const enriched = state.offers
      .map((offer) => {
        const mentor = getMemberById(state, offer.mentorId);
        const openSlots = getOfferOpenSlots(offer, nowMs);
        const ratingStats = getOfferRatingStats(state, offer);
        return {
          offer,
          mentor,
          openSlots,
          ratingStats,
        };
      })
      .filter(({ offer, mentor }) => {
        if (selectedCategory !== 'All' && offer.category !== selectedCategory) return false;
        if (selectedLevel !== 'All' && offer.level !== selectedLevel) return false;
        if (query) {
          const matchesTitle = offer.title.toLowerCase().includes(query);
          const matchesMentor =
            mentor.name.toLowerCase().includes(query) ||
            mentor.fullName.toLowerCase().includes(query);
          if (!matchesTitle && !matchesMentor) return false;
        }
        return true;
      });

    if (sortBy === 'cost-asc') {
      enriched.sort((a, b) => a.offer.cost - b.offer.cost);
    } else if (sortBy === 'cost-desc') {
      enriched.sort((a, b) => b.offer.cost - a.offer.cost);
    } else if (sortBy === 'rating-desc') {
      enriched.sort(
        (a, b) =>
          b.ratingStats.average - a.ratingStats.average ||
          b.ratingStats.count - a.ratingStats.count
      );
    }

    return enriched;
  }, [state, searchQuery, selectedCategory, selectedLevel, sortBy, nowMs]);

  const activeBookingOffer = useMemo(
    () => state.offers.find((o) => o.id === bookingOfferId) || null,
    [state.offers, bookingOfferId]
  );

  function openBookingModal(offer) {
    const openSlots = getOfferOpenSlots(offer, Date.now());
    setBookingOfferId(offer.id);
    setSelectedSlotId(openSlots[0]?.id || offer.slots[0]?.id || '');
  }

  function closeBookingModal() {
    setBookingOfferId(null);
    setSelectedSlotId('');
  }

  function handleConfirmBooking(e) {
    e.preventDefault();
    if (!activeBookingOffer || !selectedSlotId) return;
    const result = onBookSlot(activeBookingOffer.id, selectedSlotId);
    if (result?.ok) {
      closeBookingModal();
    }
  }

  const activeBookingsCount = state.sessions.filter(
    (s) => s.learnerId === activeMember.id && s.status === 'Booked'
  ).length;

  return (
    <div className="space-y-8">
      {/* Intro & Quick Rules Banner */}
      <section className="rounded-2xl border border-slate-200 bg-gradient-to-br from-white via-white to-indigo-50/60 p-5 shadow-sm dark:border-slate-800 dark:from-slate-900 dark:via-slate-900 dark:to-indigo-950/30 sm:p-6">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-center">
          <div>
            <h2 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white sm:text-2xl">
              Skill Marketplace
            </h2>
            <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
              Browse peer-taught 30 &amp; 60 minute sessions. Book with your time-credits or teach on your Mentor Desk to earn more.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2.5 text-xs font-medium">
            <span className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
              Active Bookings: <strong className="font-mono">{activeBookingsCount}/3</strong>
            </span>
            <span className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-amber-800 dark:border-amber-800/60 dark:bg-amber-950/50 dark:text-amber-300">
              Wallet: <strong className="font-mono">{activeBalance} credits</strong>
            </span>
          </div>
        </div>
      </section>

      {/* Optional Enhancement: Recommended for You */}
      {recommended.length > 0 && (
        <section aria-labelledby="recommended-heading" className="space-y-3">
          <div className="flex items-center gap-2">
            <Sparkles className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
            <h3
              id="recommended-heading"
              className="text-sm font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300"
            >
              Recommended for {activeMember.name}
            </h3>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {recommended.map(({ offer, reason }) => {
              const mentor = getMemberById(state, offer.mentorId);
              const openSlots = getOfferOpenSlots(offer, nowMs);
              const ratingStats = getOfferRatingStats(state, offer);
              return (
                <div
                  key={`rec-${offer.id}`}
                  className="flex flex-col justify-between rounded-2xl border border-indigo-200/80 bg-indigo-50/40 p-4 transition hover:border-indigo-300 dark:border-indigo-900/60 dark:bg-indigo-950/20 dark:hover:border-indigo-700"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-indigo-700 dark:text-indigo-300">
                        {reason}
                      </span>
                      <span className="flex items-center gap-1 font-semibold text-amber-600 dark:text-amber-400">
                        <Star className="h-3.5 w-3.5 fill-current" />
                        {ratingStats.count > 0 ? ratingStats.average : 'New'}
                      </span>
                    </div>
                    <h4 className="mt-1.5 font-bold text-slate-900 dark:text-white">
                      {offer.title}
                    </h4>
                    <p className="mt-1 text-xs text-slate-600 dark:text-slate-400">
                      Mentor: {mentor.fullName} · {offer.duration} min · {offer.cost} cr
                    </p>
                  </div>
                  <div className="mt-3 flex items-center justify-between">
                    <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                      {openSlots.length} open slot{openSlots.length === 1 ? '' : 's'}
                    </span>
                    <button
                      type="button"
                      onClick={() => openBookingModal(offer)}
                      className="rounded-lg bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-700"
                    >
                      Quick Book
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Search, Filters & Sort Controls */}
      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="grid gap-3 md:grid-cols-12">
          {/* Search */}
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by skill title or mentor name..."
              aria-label="Search skill offers"
              className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-9 pr-3 text-sm text-slate-900 placeholder-slate-400 focus:border-indigo-500 focus:bg-white focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-100 dark:focus:bg-slate-800"
            />
          </div>

          {/* Category Filter */}
          <div className="md:col-span-2">
            <label htmlFor="filter-category" className="sr-only">
              Filter by Category
            </label>
            <div className="relative">
              <Filter className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
              <select
                id="filter-category"
                value={selectedCategory}
                onChange={(e) => setSelectedCategory(e.target.value)}
                className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2 pl-8 pr-3 text-sm font-medium text-slate-700 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
              >
                <option value="All">All Categories</option>
                {CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {cat}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Level Filter */}
          <div className="md:col-span-2">
            <label htmlFor="filter-level" className="sr-only">
              Filter by Level
            </label>
            <select
              id="filter-level"
              value={selectedLevel}
              onChange={(e) => setSelectedLevel(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="All">All Levels</option>
              {LEVELS.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
            </select>
          </div>

          {/* Sort */}
          <div className="md:col-span-3">
            <label htmlFor="sort-offers" className="sr-only">
              Sort Offers
            </label>
            <select
              id="sort-offers"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-700 focus:border-indigo-500 focus:outline-none dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200"
            >
              <option value="default">Sort: Featured</option>
              <option value="cost-asc">Credit Cost: Low to High</option>
              <option value="cost-desc">Credit Cost: High to Low</option>
              <option value="rating-desc">Average Rating: Highest</option>
            </select>
          </div>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>
            Showing <strong>{filteredOffers.length}</strong> of {state.offers.length} skill offers
          </span>
          {(searchQuery || selectedCategory !== 'All' || selectedLevel !== 'All' || sortBy !== 'default') && (
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setSelectedCategory('All');
                setSelectedLevel('All');
                setSortBy('default');
              }}
              className="font-semibold text-indigo-600 hover:underline dark:text-indigo-400"
            >
              Clear filters
            </button>
          )}
        </div>
      </section>

      {/* Skill Offers Grid */}
      {filteredOffers.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-white p-10 text-center dark:border-slate-700 dark:bg-slate-900">
          <p className="text-base font-semibold text-slate-700 dark:text-slate-200">
            No skill offers match your search or filters.
          </p>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Try clearing your filters or searching another skill or mentor.
          </p>
        </div>
      ) : (
        <section className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredOffers.map(({ offer, mentor, openSlots, ratingStats }) => {
            const isOwnOffer = offer.mentorId === activeMember.id;
            const isFullyBooked = openSlots.length === 0;
            const catClass =
              CATEGORY_COLORS[offer.category] ||
              'bg-slate-100 text-slate-700 border-slate-200';
            const lvlClass = LEVEL_COLORS[offer.level] || 'bg-slate-100 text-slate-700';

            return (
              <article
                key={offer.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition hover:-translate-y-0.5 hover:shadow-md dark:border-slate-800 dark:bg-slate-900"
              >
                <div>
                  {/* Badges Row */}
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={`rounded-lg border px-2 py-0.5 text-xs font-semibold ${catClass}`}>
                        {offer.category}
                      </span>
                      <span className={`rounded-lg px-2 py-0.5 text-xs font-semibold ${lvlClass}`}>
                        {offer.level}
                      </span>
                    </div>

                    {isFullyBooked ? (
                      <span className="rounded-full bg-rose-100 px-2.5 py-0.5 text-xs font-bold text-rose-700 dark:bg-rose-950/80 dark:text-rose-300">
                        Fully Booked
                      </span>
                    ) : isOwnOffer ? (
                      <span className="rounded-full bg-indigo-100 px-2.5 py-0.5 text-xs font-bold text-indigo-700 dark:bg-indigo-950/80 dark:text-indigo-300">
                        Your Offer
                      </span>
                    ) : null}
                  </div>

                  {/* Title & Description */}
                  <h3 className="mt-3 text-base font-bold leading-snug text-slate-900 dark:text-white">
                    {offer.title}
                  </h3>
                  <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-slate-600 dark:text-slate-400">
                    {offer.description}
                  </p>

                  {/* Mentor & Rating */}
                  <div className="mt-4 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2">
                      <span
                        className={`flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold text-white ${mentor.accent}`}
                      >
                        {mentor.initials}
                      </span>
                      <span className="font-semibold text-slate-700 dark:text-slate-200">
                        {mentor.fullName}
                      </span>
                    </div>
                    <div className="flex items-center gap-1 font-semibold text-slate-700 dark:text-slate-200">
                      <Star
                        className={`h-3.5 w-3.5 ${
                          ratingStats.count > 0
                            ? 'fill-amber-400 text-amber-400'
                            : 'text-slate-300 dark:text-slate-600'
                        }`}
                      />
                      <span>
                        {ratingStats.count > 0
                          ? `${ratingStats.average} (${ratingStats.count})`
                          : 'No ratings (0)'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Metadata & Action */}
                <div className="mt-4 border-t border-slate-100 pt-3.5 dark:border-slate-800">
                  <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {offer.duration} min
                    </span>
                    <span className="flex items-center gap-1 font-semibold text-amber-700 dark:text-amber-400">
                      <Coins className="h-3.5 w-3.5" />
                      {offer.cost} credit{offer.cost === 1 ? '' : 's'}
                    </span>
                    <span
                      className={`font-semibold ${
                        isFullyBooked
                          ? 'text-rose-600 dark:text-rose-400'
                          : 'text-emerald-600 dark:text-emerald-400'
                      }`}
                    >
                      {openSlots.length} open slot{openSlots.length === 1 ? '' : 's'}
                    </span>
                  </div>

                  <button
                    type="button"
                    disabled={isFullyBooked || isOwnOffer}
                    onClick={() => openBookingModal(offer)}
                    className={`mt-3 w-full rounded-xl px-4 py-2 text-sm font-semibold transition ${
                      isFullyBooked || isOwnOffer
                        ? 'cursor-not-allowed bg-slate-100 text-slate-400 dark:bg-slate-800 dark:text-slate-500'
                        : 'bg-indigo-600 text-white hover:bg-indigo-700 active:scale-[0.99]'
                    }`}
                  >
                    {isFullyBooked
                      ? 'Fully Booked'
                      : isOwnOffer
                        ? 'Your Own Offer (Cannot Book)'
                        : 'Select Time Slot & Book'}
                  </button>
                </div>
              </article>
            );
          })}
        </section>
      )}

      {/* Slot Selection & Booking Modal */}
      {activeBookingOffer && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="booking-modal-title"
          className="fixed inset-0 z-40 flex items-center justify-center bg-slate-950/60 p-4 backdrop-blur-sm"
        >
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-2xl dark:border-slate-700 dark:bg-slate-900">
            <div className="flex items-start justify-between gap-3">
              <div>
                <span className="text-xs font-bold uppercase tracking-wider text-indigo-600 dark:text-indigo-400">
                  Book Skill Session
                </span>
                <h3
                  id="booking-modal-title"
                  className="mt-0.5 text-lg font-bold text-slate-900 dark:text-white"
                >
                  {activeBookingOffer.title}
                </h3>
                <p className="mt-1 flex flex-wrap items-center gap-3 text-xs text-slate-500 dark:text-slate-400">
                  <span className="flex items-center gap-1">
                    <User className="h-3.5 w-3.5" />
                    {getMemberById(state, activeBookingOffer.mentorId).fullName}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    {activeBookingOffer.duration} min
                  </span>
                  <span className="flex items-center gap-1 font-semibold text-amber-700 dark:text-amber-400">
                    <Coins className="h-3.5 w-3.5" />
                    {activeBookingOffer.cost} credit{activeBookingOffer.cost === 1 ? '' : 's'}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={closeBookingModal}
                aria-label="Close booking dialog"
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700 dark:hover:bg-slate-800 dark:hover:text-slate-200"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleConfirmBooking} className="mt-5 space-y-4">
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 dark:text-slate-400">
                  Available &amp; Scheduled Slots
                </label>
                <div className="mt-2 max-h-64 space-y-2 overflow-y-auto pr-1">
                  {activeBookingOffer.slots
                    .slice()
                    .sort(
                      (a, b) =>
                        new Date(a.startTime).getTime() - new Date(b.startTime).getTime()
                    )
                    .map((slot) => {
                      const slotMs = new Date(slot.startTime).getTime();
                      const isPast = slotMs <= Date.now();
                      const isTaken = slot.bookedBySessionId !== null;
                      const isSelected = selectedSlotId === slot.id;

                      return (
                        <label
                          key={slot.id}
                          className={`flex cursor-pointer items-center justify-between rounded-xl border p-3 text-sm transition ${
                            isSelected
                              ? 'border-indigo-600 bg-indigo-50/70 dark:border-indigo-500 dark:bg-indigo-950/50'
                              : 'border-slate-200 bg-slate-50/60 hover:border-slate-300 dark:border-slate-700 dark:bg-slate-800/60'
                          }`}
                        >
                          <div className="flex items-center gap-3">
                            <input
                              type="radio"
                              name="slotId"
                              value={slot.id}
                              checked={isSelected}
                              onChange={() => setSelectedSlotId(slot.id)}
                              className="h-4 w-4 text-indigo-600 focus:ring-indigo-500"
                            />
                            <div>
                              <div className="flex items-center gap-1.5 font-semibold text-slate-900 dark:text-white">
                                <Calendar className="h-3.5 w-3.5 text-indigo-500" />
                                {formatDateTime(slot.startTime)}
                              </div>
                              <div className="text-xs text-slate-500 dark:text-slate-400">
                                {formatRelativeTime(slot.startTime)}
                              </div>
                            </div>
                          </div>

                          {isTaken ? (
                            <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-bold text-rose-700 dark:bg-rose-950 dark:text-rose-300">
                              Taken ({slot.bookedBySessionId})
                            </span>
                          ) : isPast ? (
                            <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[11px] font-bold text-slate-600 dark:bg-slate-700 dark:text-slate-300">
                              Past
                            </span>
                          ) : (
                            <span className="rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-bold text-emerald-700 dark:bg-emerald-950 dark:text-emerald-300">
                              Open
                            </span>
                          )}
                        </label>
                      );
                    })}
                </div>
              </div>

              {activeBalance < activeBookingOffer.cost && (
                <div className="flex items-center gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs font-medium text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/60 dark:text-amber-200">
                  <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
                  <span>
                    Your balance ({activeBalance} credits) is below this session&apos;s cost ({activeBookingOffer.cost} credits). Confirming will trigger validation.
                  </span>
                </div>
              )}

              <div className="flex items-center justify-end gap-2.5 border-t border-slate-100 pt-4 dark:border-slate-800">
                <button
                  type="button"
                  onClick={closeBookingModal}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={!selectedSlotId}
                  className="rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-50"
                >
                  Confirm Booking (-{activeBookingOffer.cost} cr)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
