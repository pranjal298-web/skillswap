import {
  CATEGORIES,
  INITIAL_CREDITS,
  LEVELS,
  MAX_ACTIVE_BOOKINGS,
  createSeedState,
} from '../data/seedData.js';

export const STORAGE_KEY = 'skillswap_state_v1';
export const THEME_KEY = 'skillswap_theme_v1';

const MINUTE = 60 * 1000;
const HOUR = 60 * MINUTE;

export function loadState() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seed = createSeedState();
      saveState(seed);
      return seed;
    }
    const parsed = JSON.parse(raw);
    if (
      !parsed ||
      !Array.isArray(parsed.members) ||
      !Array.isArray(parsed.offers) ||
      !Array.isArray(parsed.sessions) ||
      !Array.isArray(parsed.ledger)
    ) {
      const seed = createSeedState();
      saveState(seed);
      return seed;
    }
    return parsed;
  } catch {
    const seed = createSeedState();
    saveState(seed);
    return seed;
  }
}

export function saveState(state) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors in restricted environments
  }
}

export function resetDemoState() {
  const seed = createSeedState();
  saveState(seed);
  return seed;
}

export function getMemberById(state, memberId) {
  return state.members.find((m) => m.id === memberId) || state.members[0];
}

export function getMemberLedger(state, memberId) {
  return state.ledger
    .filter((entry) => entry.memberId === memberId)
    .slice()
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
}

/**
 * Strict integrity calculation:
 * Current balance ALWAYS equals 10 + sum(non-starting transactions),
 * which also equals sum(all ledger entries including Starting Bonus +10).
 */
export function getMemberLedgerSummary(state, memberId) {
  const entries = state.ledger.filter((entry) => entry.memberId === memberId);
  const startingSum = entries
    .filter((e) => e.type === 'Starting Bonus')
    .reduce((sum, e) => sum + e.amount, 0);
  const netTransactions = entries
    .filter((e) => e.type !== 'Starting Bonus')
    .reduce((sum, e) => sum + e.amount, 0);
  const totalSum = entries.reduce((sum, e) => sum + e.amount, 0);

  const totalEarned = entries
    .filter((e) => e.type === 'Earning')
    .reduce((sum, e) => sum + e.amount, 0);
  const totalSpent = entries
    .filter((e) => e.type === 'Booking')
    .reduce((sum, e) => sum + Math.abs(e.amount), 0);
  const totalRefunded = entries
    .filter((e) => e.type === 'Refund')
    .reduce((sum, e) => sum + e.amount, 0);

  const balance = INITIAL_CREDITS + netTransactions;
  const isIntegrityValid = startingSum === INITIAL_CREDITS && balance === totalSum;

  return {
    startingCredits: INITIAL_CREDITS,
    netTransactions,
    balance,
    totalEarned,
    totalSpent,
    totalRefunded,
    isIntegrityValid,
    entryCount: entries.length,
  };
}

export function getMemberBalance(state, memberId) {
  return getMemberLedgerSummary(state, memberId).balance;
}

export function getOfferOpenSlots(offer, nowMs = Date.now()) {
  return offer.slots
    .filter((slot) => !slot.bookedBySessionId && new Date(slot.startTime).getTime() > nowMs)
    .slice()
    .sort((a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime());
}

export function getOfferRatingStats(state, offer) {
  const sessionRatings = state.sessions
    .filter((s) => s.offerId === offer.id && typeof s.rating === 'number')
    .map((s) => s.rating);
  const allRatings = [...(offer.seedRatings || []), ...sessionRatings];
  if (allRatings.length === 0) {
    return { average: 0, count: 0 };
  }
  const sum = allRatings.reduce((acc, r) => acc + r, 0);
  return {
    average: Number((sum / allRatings.length).toFixed(1)),
    count: allRatings.length,
  };
}

export function getRecommendedOffers(state, memberId, nowMs = Date.now()) {
  const memberSessions = state.sessions.filter(
    (s) => s.learnerId === memberId && (s.status === 'Booked' || s.status === 'Completed')
  );
  const categoryScores = new Map();
  for (const session of memberSessions) {
    categoryScores.set(session.category, (categoryScores.get(session.category) || 0) + 1);
  }

  const eligibleOffers = state.offers.filter(
    (offer) => offer.mentorId !== memberId && getOfferOpenSlots(offer, nowMs).length > 0
  );

  if (categoryScores.size === 0) {
    return eligibleOffers
      .map((offer) => ({ offer, rating: getOfferRatingStats(state, offer).average, reason: 'Top-rated community skill' }))
      .sort((a, b) => b.rating - a.rating)
      .slice(0, 3);
  }

  const matched = eligibleOffers
    .filter((offer) => categoryScores.has(offer.category))
    .map((offer) => ({
      offer,
      score: categoryScores.get(offer.category),
      rating: getOfferRatingStats(state, offer).average,
      reason: `Based on your ${offer.category} sessions`,
    }))
    .sort((a, b) => b.score - a.score || b.rating - a.rating);

  if (matched.length >= 3) {
    return matched.slice(0, 3);
  }

  const usedIds = new Set(matched.map((item) => item.offer.id));
  const fallback = eligibleOffers
    .filter((offer) => !usedIds.has(offer.id))
    .map((offer) => ({
      offer,
      score: 0,
      rating: getOfferRatingStats(state, offer).average,
      reason: 'Highly rated peer offer',
    }))
    .sort((a, b) => b.rating - a.rating);

  return [...matched, ...fallback].slice(0, 3);
}

/**
 * Centralized 5-point Booking Validation & State Transition
 */
export function bookSession(state, { learnerId, offerId, slotId }, nowMs = Date.now()) {
  const offer = state.offers.find((o) => o.id === offerId);
  if (!offer) {
    return { ok: false, error: 'Selected skill offer could not be found.' };
  }

  // Rule 5: Learner cannot book their own offer
  if (offer.mentorId === learnerId) {
    return { ok: false, error: 'You cannot book your own skill offer.' };
  }

  const slot = offer.slots.find((s) => s.id === slotId);
  if (!slot) {
    return { ok: false, error: 'Selected time slot could not be found.' };
  }

  // Rule 2a: Slot already taken by another learner
  if (slot.bookedBySessionId !== null) {
    return { ok: false, error: 'This time slot is already taken by another learner.' };
  }

  // Rule 2b: Slot is in the past
  const slotStartMs = new Date(slot.startTime).getTime();
  if (Number.isNaN(slotStartMs) || slotStartMs <= nowMs) {
    return { ok: false, error: 'This time slot is in the past and cannot be booked.' };
  }

  // Rule 1: Learner has enough credits
  const balance = getMemberBalance(state, learnerId);
  if (balance < offer.cost) {
    return {
      ok: false,
      error: `Insufficient credits: you have ${balance} credit${balance === 1 ? '' : 's'}, but this session costs ${offer.cost}.`,
    };
  }

  // Rule 3: Learner already has 3 active ("Booked") sessions
  const activeLearnerSessions = state.sessions.filter(
    (s) => s.learnerId === learnerId && s.status === 'Booked'
  );
  if (activeLearnerSessions.length >= MAX_ACTIVE_BOOKINGS) {
    return {
      ok: false,
      error: `Booking limit reached: you already have ${MAX_ACTIVE_BOOKINGS} active Booked sessions.`,
    };
  }

  // Rule 4: Overlapping with another "Booked" session
  const slotEndMs = slotStartMs + offer.duration * MINUTE;
  const overlapping = activeLearnerSessions.find((existing) => {
    const existingStartMs = new Date(existing.startTime).getTime();
    const existingEndMs = existingStartMs + existing.duration * MINUTE;
    return slotStartMs < existingEndMs && existingStartMs < slotEndMs;
  });

  if (overlapping) {
    return {
      ok: false,
      error: `Time conflict: this slot overlaps with your existing session ${overlapping.id} (${overlapping.skillTitle}).`,
    };
  }

  const bookingId = `BK-${state.nextBookingNumber}`;
  const txId = `TX-${state.nextTxNumber}`;
  const nowIso = new Date(nowMs).toISOString();

  const newSession = {
    id: bookingId,
    offerId: offer.id,
    slotId: slot.id,
    mentorId: offer.mentorId,
    learnerId,
    skillTitle: offer.title,
    category: offer.category,
    duration: offer.duration,
    startTime: slot.startTime,
    cost: offer.cost,
    status: 'Booked',
    createdAt: nowIso,
    rating: null,
  };

  const newLedgerEntry = {
    id: txId,
    memberId: learnerId,
    timestamp: nowIso,
    type: 'Booking',
    amount: -offer.cost,
    relatedId: bookingId,
    note: `Booked ${offer.title}`,
  };

  const nextOffers = state.offers.map((o) =>
    o.id !== offer.id
      ? o
      : {
          ...o,
          slots: o.slots.map((s) =>
            s.id === slot.id ? { ...s, bookedBySessionId: bookingId } : s
          ),
        }
  );

  const nextState = {
    ...state,
    offers: nextOffers,
    sessions: [newSession, ...state.sessions],
    ledger: [...state.ledger, newLedgerEntry],
    nextBookingNumber: state.nextBookingNumber + 1,
    nextTxNumber: state.nextTxNumber + 1,
  };

  return {
    ok: true,
    state: nextState,
    booking: newSession,
    message: `Confirmed ${bookingId} for "${offer.title}" (-${offer.cost} credits).`,
  };
}

/**
 * Computes cancellation refund tier for UI preview & centralized execution.
 */
export function getCancellationPreview(session, nowMs = Date.now()) {
  const startMs = new Date(session.startTime).getTime();
  const msUntilStart = startMs - nowMs;
  const isFullRefund = msUntilStart >= 2 * HOUR;
  const refundAmount = isFullRefund ? session.cost : Math.floor(session.cost * 0.5);
  return {
    isFullRefund,
    refundPercentage: isFullRefund ? 100 : 50,
    refundAmount,
    hoursUntilStart: msUntilStart / HOUR,
  };
}

/**
 * Centralized Cancellation State Transition
 */
export function cancelSession(state, { sessionId, actorId }, nowMs = Date.now()) {
  const session = state.sessions.find((s) => s.id === sessionId);
  if (!session) {
    return { ok: false, error: 'Booking could not be found.' };
  }
  if (session.learnerId !== actorId) {
    return { ok: false, error: 'Only the learner who booked this session can cancel it.' };
  }
  if (session.status !== 'Booked') {
    return {
      ok: false,
      error: `Cannot cancel session ${session.id}: current status is "${session.status}".`,
    };
  }

  const preview = getCancellationPreview(session, nowMs);
  const nowIso = new Date(nowMs).toISOString();
  const txId = `TX-${state.nextTxNumber}`;

  const refundEntry = {
    id: txId,
    memberId: session.learnerId,
    timestamp: nowIso,
    type: 'Refund',
    amount: preview.refundAmount,
    relatedId: session.id,
    note: `${preview.refundPercentage}% cancellation refund (${session.skillTitle})`,
  };

  const nextSessions = state.sessions.map((s) =>
    s.id === session.id
      ? {
          ...s,
          status: 'Cancelled',
          cancelledAt: nowIso,
          refundAmount: preview.refundAmount,
        }
      : s
  );

  // Free the slot so others can book it again
  const nextOffers = state.offers.map((o) =>
    o.id !== session.offerId
      ? o
      : {
          ...o,
          slots: o.slots.map((slot) =>
            slot.id === session.slotId ? { ...slot, bookedBySessionId: null } : slot
          ),
        }
  );

  const nextState = {
    ...state,
    offers: nextOffers,
    sessions: nextSessions,
    ledger: [...state.ledger, refundEntry],
    nextTxNumber: state.nextTxNumber + 1,
  };

  return {
    ok: true,
    state: nextState,
    refundAmount: preview.refundAmount,
    message: `Cancelled ${session.id} (${preview.refundPercentage}% refund: +${preview.refundAmount} credit${preview.refundAmount === 1 ? '' : 's'}). Slot is now open again.`,
  };
}

/**
 * Centralized Rating State Transition (1-5 stars, once per Completed session)
 */
export function rateSession(state, { sessionId, learnerId, stars }) {
  const session = state.sessions.find((s) => s.id === sessionId);
  if (!session) {
    return { ok: false, error: 'Session not found.' };
  }
  if (session.learnerId !== learnerId) {
    return { ok: false, error: 'Only the learner can rate this session.' };
  }
  if (session.status !== 'Completed') {
    return { ok: false, error: 'You can only rate a session after it is Completed.' };
  }
  if (session.rating !== null && session.rating !== undefined) {
    return { ok: false, error: `You have already rated session ${session.id} (${session.rating}/5 stars).` };
  }
  const numericStars = Number(stars);
  if (!Number.isInteger(numericStars) || numericStars < 1 || numericStars > 5) {
    return { ok: false, error: 'Rating must be between 1 and 5 stars.' };
  }

  const nextSessions = state.sessions.map((s) =>
    s.id === session.id ? { ...s, rating: numericStars } : s
  );

  const nextState = {
    ...state,
    sessions: nextSessions,
  };

  return {
    ok: true,
    state: nextState,
    message: `Submitted ${numericStars}-star rating for "${session.skillTitle}".`,
  };
}

/**
 * Centralized Mentor Completion State Transition
 */
export function completeSession(state, { sessionId, mentorId }, nowMs = Date.now()) {
  const session = state.sessions.find((s) => s.id === sessionId);
  if (!session) {
    return { ok: false, error: 'Booking not found.' };
  }
  if (session.mentorId !== mentorId) {
    return { ok: false, error: 'Only the mentor of this offer can mark it completed.' };
  }
  if (session.status !== 'Booked') {
    return {
      ok: false,
      error: `Cannot complete ${session.id}: status is "${session.status}".`,
    };
  }

  const startMs = new Date(session.startTime).getTime();
  if (nowMs < startMs) {
    return {
      ok: false,
      error: `Cannot complete ${session.id} yet: session start time (${formatDateTime(session.startTime)}) has not passed.`,
    };
  }

  const nowIso = new Date(nowMs).toISOString();
  const txId = `TX-${state.nextTxNumber}`;

  const earningEntry = {
    id: txId,
    memberId: mentorId,
    timestamp: nowIso,
    type: 'Earning',
    amount: session.cost,
    relatedId: session.id,
    note: `Completed mentoring: ${session.skillTitle}`,
  };

  const nextSessions = state.sessions.map((s) =>
    s.id === session.id ? { ...s, status: 'Completed', completedAt: nowIso } : s
  );

  const nextState = {
    ...state,
    sessions: nextSessions,
    ledger: [...state.ledger, earningEntry],
    nextTxNumber: state.nextTxNumber + 1,
  };

  return {
    ok: true,
    state: nextState,
    message: `Marked ${session.id} as Completed! +${session.cost} credits transferred to your wallet.`,
  };
}

/**
 * Centralized Offer Creation State Transition
 */
export function createOffer(
  state,
  { mentorId, title, description, category, level, duration, cost, slotTimes },
  nowMs = Date.now()
) {
  const cleanTitle = (title || '').trim();
  const cleanDescription = (description || '').trim();

  if (cleanTitle.length < 3) {
    return { ok: false, error: 'Skill title must be at least 3 characters long.' };
  }
  if (!CATEGORIES.includes(category)) {
    return { ok: false, error: 'Please select a valid skill category.' };
  }
  if (!LEVELS.includes(level)) {
    return { ok: false, error: 'Please select a valid skill level.' };
  }
  const numericDuration = Number(duration);
  if (numericDuration !== 30 && numericDuration !== 60) {
    return { ok: false, error: 'Duration must be either 30 or 60 minutes.' };
  }
  const numericCost = Number(cost);
  if (!Number.isInteger(numericCost) || numericCost < 1 || numericCost > 5) {
    return { ok: false, error: 'Credit cost must be a whole number between 1 and 5.' };
  }
  if (!Array.isArray(slotTimes) || slotTimes.length === 0) {
    return { ok: false, error: 'Please add at least one future time slot.' };
  }

  const parsedTimes = [];
  const seenMs = new Set();
  for (const rawTime of slotTimes) {
    const ms = new Date(rawTime).getTime();
    if (Number.isNaN(ms)) {
      return { ok: false, error: 'One or more time slots have an invalid date/time.' };
    }
    if (ms <= nowMs) {
      return { ok: false, error: 'All time slots for a new offer must be in the future.' };
    }
    if (seenMs.has(ms)) {
      return { ok: false, error: 'Duplicate time slots are not allowed on the same offer.' };
    }
    seenMs.add(ms);
    parsedTimes.push(ms);
  }

  parsedTimes.sort((a, b) => a - b);

  const offerId = `OFF-${state.nextOfferNumber}`;
  const slots = parsedTimes.map((ms, idx) => ({
    id: `SL-${state.nextOfferNumber}0${idx + 1}`,
    startTime: new Date(ms).toISOString(),
    bookedBySessionId: null,
  }));

  const newOffer = {
    id: offerId,
    mentorId,
    title: cleanTitle,
    description:
      cleanDescription || `Peer mentoring session on ${cleanTitle} (${level}, ${numericDuration} min).`,
    category,
    level,
    duration: numericDuration,
    cost: numericCost,
    seedRatings: [],
    slots,
  };

  const nextState = {
    ...state,
    offers: [newOffer, ...state.offers],
    nextOfferNumber: state.nextOfferNumber + 1,
  };

  return {
    ok: true,
    state: nextState,
    offer: newOffer,
    message: `Published "${cleanTitle}" (${slots.length} slot${slots.length === 1 ? '' : 's'}) to the Skill Marketplace.`,
  };
}

export function formatDateTime(isoString) {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return 'Invalid date';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export function formatRelativeTime(isoString, nowMs = Date.now()) {
  const targetMs = new Date(isoString).getTime();
  const diffMs = targetMs - nowMs;
  const absMins = Math.round(Math.abs(diffMs) / MINUTE);

  if (absMins < 60) {
    return diffMs >= 0 ? `in ${absMins}m` : `${absMins}m ago`;
  }
  const absHours = Math.round(absMins / 60);
  if (absHours < 48) {
    return diffMs >= 0 ? `in ${absHours}h` : `${absHours}h ago`;
  }
  const absDays = Math.round(absHours / 24);
  return diffMs >= 0 ? `in ${absDays}d` : `${absDays}d ago`;
}

function escapeCsvCell(value) {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildLedgerCsv(entries, memberName) {
  const header = ['Transaction ID', 'Member', 'Date/Time', 'Type', 'Amount', 'Related ID', 'Note'];
  const rows = entries.map((e) => [
    e.id,
    memberName,
    new Date(e.timestamp).toISOString(),
    e.type,
    e.amount > 0 ? `+${e.amount}` : `${e.amount}`,
    e.relatedId,
    e.note || '',
  ]);
  return [header, ...rows].map((row) => row.map(escapeCsvCell).join(',')).join('\n');
}
