import React, { useCallback, useEffect, useMemo, useState } from 'react';
import Header from './components/Header.jsx';
import ToastContainer from './components/ToastContainer.jsx';
import Marketplace from './components/Marketplace.jsx';
import CreditWallet from './components/CreditWallet.jsx';
import MySessions from './components/MySessions.jsx';
import MentorDesk from './components/MentorDesk.jsx';
import { ROLL_NUMBER } from './data/seedData.js';
import {
  THEME_KEY,
  bookSession,
  cancelSession,
  completeSession,
  createOffer,
  getMemberBalance,
  getMemberById,
  loadState,
  rateSession,
  resetDemoState,
  saveState,
} from './engine/skillSwapEngine.js';

export default function App() {
  const [state, setState] = useState(() => loadState());
  const [activeTab, setActiveTab] = useState('marketplace');
  const [toasts, setToasts] = useState([]);
  const [darkMode, setDarkMode] = useState(() => {
    try {
      return window.localStorage.getItem(THEME_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    saveState(state);
  }, [state]);

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      window.localStorage.setItem(THEME_KEY, darkMode ? 'dark' : 'light');
    } catch {
      // Ignore storage errors
    }
  }, [darkMode]);

  const notify = useCallback((type, message) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev.slice(-3), { id, type, message }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 5000);
  }, []);

  const dismissToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const activeMember = useMemo(
    () => getMemberById(state, state.activeMemberId),
    [state]
  );

  const activeBalance = useMemo(
    () => getMemberBalance(state, activeMember.id),
    [state, activeMember.id]
  );

  const activeBookingsCount = useMemo(
    () =>
      state.sessions.filter(
        (s) => s.learnerId === activeMember.id && s.status === 'Booked'
      ).length,
    [state.sessions, activeMember.id]
  );

  const mentorActionCount = useMemo(
    () =>
      state.sessions.filter(
        (s) => s.mentorId === activeMember.id && s.status === 'Booked'
      ).length,
    [state.sessions, activeMember.id]
  );

  function handleSwitchMember(memberId) {
    const member = getMemberById(state, memberId);
    setState((prev) => ({ ...prev, activeMemberId: member.id }));
    notify('info', `Switched active member to ${member.fullName}.`);
  }

  function handleResetDemo() {
    const fresh = resetDemoState();
    setState(fresh);
    notify('success', 'Demo data restored to initial seed state.');
  }

  function handleBookSlot(offerId, slotId) {
    const result = bookSession(state, {
      learnerId: activeMember.id,
      offerId,
      slotId,
    });
    if (!result.ok) {
      notify('error', result.error);
      return result;
    }
    setState(result.state);
    notify('success', result.message);
    return result;
  }

  function handleCancelSession(sessionId) {
    const result = cancelSession(state, {
      sessionId,
      actorId: activeMember.id,
    });
    if (!result.ok) {
      notify('error', result.error);
      return result;
    }
    setState(result.state);
    notify('success', result.message);
    return result;
  }

  function handleRateSession(sessionId, stars) {
    const result = rateSession(state, {
      sessionId,
      learnerId: activeMember.id,
      stars,
    });
    if (!result.ok) {
      notify('error', result.error);
      return result;
    }
    setState(result.state);
    notify('success', result.message);
    return result;
  }

  function handleCreateOffer(payload) {
    const result = createOffer(state, {
      mentorId: activeMember.id,
      ...payload,
    });
    if (!result.ok) {
      notify('error', result.error);
      return result;
    }
    setState(result.state);
    notify('success', result.message);
    return result;
  }

  function handleCompleteSession(sessionId) {
    const result = completeSession(state, {
      sessionId,
      mentorId: activeMember.id,
    });
    if (!result.ok) {
      notify('error', result.error);
      return result;
    }
    setState(result.state);
    notify('success', result.message);
    return result;
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 transition-colors dark:bg-slate-950 dark:text-slate-100">
      <Header
        members={state.members}
        activeMember={activeMember}
        activeBalance={activeBalance}
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onSwitchMember={handleSwitchMember}
        onResetDemo={handleResetDemo}
        darkMode={darkMode}
        onToggleDarkMode={() => setDarkMode((d) => !d)}
        activeBookingsCount={activeBookingsCount}
        mentorActionCount={mentorActionCount}
      />

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
        {activeTab === 'marketplace' && (
          <Marketplace
            state={state}
            activeMember={activeMember}
            activeBalance={activeBalance}
            onBookSlot={handleBookSlot}
          />
        )}

        {activeTab === 'wallet' && (
          <CreditWallet
            state={state}
            activeMember={activeMember}
            onNotify={notify}
          />
        )}

        {activeTab === 'sessions' && (
          <MySessions
            state={state}
            activeMember={activeMember}
            onCancelSession={handleCancelSession}
            onRateSession={handleRateSession}
            onGoToMarketplace={() => setActiveTab('marketplace')}
          />
        )}

        {activeTab === 'mentor' && (
          <MentorDesk
            state={state}
            activeMember={activeMember}
            onCreateOffer={handleCreateOffer}
            onCompleteSession={handleCompleteSession}
            onNotify={notify}
          />
        )}
      </main>

      <footer className="border-t border-slate-200/80 bg-white/60 py-4 text-center text-xs text-slate-500 dark:border-slate-800 dark:bg-slate-900/40 dark:text-slate-400">
        SkillSwap Peer Skill Exchange · Roll No: <span className="font-mono font-semibold">{ROLL_NUMBER}</span> · Persisted locally in browser storage
      </footer>
    </div>
  );
}
