import React from 'react';
import {
  ArrowLeftRight,
  BookOpen,
  Briefcase,
  CalendarCheck,
  Coins,
  Moon,
  RotateCcw,
  Sun,
  UserCheck,
  Wallet,
} from 'lucide-react';
import { ROLL_NUMBER } from '../data/seedData.js';

const TABS = [
  { id: 'marketplace', label: 'Skill Marketplace', icon: BookOpen },
  { id: 'wallet', label: 'Credit Wallet', icon: Wallet },
  { id: 'sessions', label: 'My Sessions', icon: CalendarCheck },
  { id: 'mentor', label: 'Mentor Desk', icon: Briefcase },
];

export default function Header({
  members,
  activeMember,
  activeBalance,
  activeTab,
  onSelectTab,
  onSwitchMember,
  onResetDemo,
  darkMode,
  onToggleDarkMode,
  activeBookingsCount,
  mentorActionCount,
}) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/90 backdrop-blur-md dark:border-slate-800 dark:bg-slate-900/90">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Top Row: Brand, Controls, and Prominent Roll Number in Top Corner */}
        <div className="flex flex-wrap items-center justify-between gap-3 py-3">
          {/* Brand */}
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-indigo-600 to-violet-600 text-white shadow-sm">
              <ArrowLeftRight className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold tracking-tight text-slate-900 dark:text-white sm:text-xl">
                  SkillSwap
                </h1>
                <span className="hidden rounded-full bg-indigo-50 px-2 py-0.5 text-[11px] font-semibold text-indigo-700 dark:bg-indigo-950/70 dark:text-indigo-300 sm:inline-block">
                  Time-Credit Exchange
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                1 credit = peer mentoring session
              </p>
            </div>
          </div>

          {/* Right Controls + Top-Corner Roll Number */}
          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            {/* Active Balance Pill */}
            <button
              type="button"
              onClick={() => onSelectTab('wallet')}
              title="View Credit Wallet"
              className="flex items-center gap-1.5 rounded-xl border border-amber-200 bg-amber-50 px-3 py-1.5 text-sm font-semibold text-amber-800 transition hover:bg-amber-100 dark:border-amber-800/60 dark:bg-amber-950/50 dark:text-amber-300 dark:hover:bg-amber-900/50"
            >
              <Coins className="h-4 w-4 text-amber-600 dark:text-amber-400" />
              <span className="font-mono">{activeBalance}</span>
              <span className="hidden text-xs font-medium sm:inline">credits</span>
            </button>

            {/* Member Switcher */}
            <div className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-2.5 py-1.5 dark:border-slate-700 dark:bg-slate-800">
              <UserCheck className="h-4 w-4 text-indigo-600 dark:text-indigo-400" />
              <label htmlFor="member-switcher" className="sr-only">
                Active Member
              </label>
              <select
                id="member-switcher"
                value={activeMember.id}
                onChange={(e) => onSwitchMember(e.target.value)}
                className="bg-transparent text-sm font-semibold text-slate-800 focus:outline-none dark:text-slate-100"
              >
                {members.map((member) => (
                  <option
                    key={member.id}
                    value={member.id}
                    className="bg-white text-slate-900 dark:bg-slate-800 dark:text-slate-100"
                  >
                    {member.name} ({member.role.split(' ')[0]})
                  </option>
                ))}
              </select>
            </div>

            {/* Dark Mode Toggle */}
            <button
              type="button"
              onClick={onToggleDarkMode}
              aria-label={darkMode ? 'Switch to light mode' : 'Switch to dark mode'}
              title={darkMode ? 'Light Mode' : 'Dark Mode'}
              className="flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-300 dark:hover:bg-slate-700"
            >
              {darkMode ? <Sun className="h-4 w-4 text-amber-400" /> : <Moon className="h-4 w-4" />}
            </button>

            {/* Reset Demo Data */}
            <button
              type="button"
              onClick={onResetDemo}
              className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:border-rose-300 hover:bg-rose-50 hover:text-rose-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:border-rose-800 dark:hover:bg-rose-950/60 dark:hover:text-rose-300"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset Demo Data</span>
            </button>

            {/* Prominent Roll Number Badge in Top Corner */}
            <div
              data-testid="roll-number-badge"
              className="flex items-center gap-1.5 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-bold tracking-wide text-white shadow-sm ring-2 ring-indigo-500/30 dark:bg-indigo-600 dark:ring-indigo-400/40"
            >
              <span className="text-slate-300 dark:text-indigo-100">Roll No:</span>
              <span className="font-mono text-sm text-amber-300 dark:text-white">
                {ROLL_NUMBER}
              </span>
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <nav aria-label="Primary Navigation" className="-mb-px flex gap-1 overflow-x-auto pb-0.5">
          {TABS.map((tab) => {
            const Icon = tab.icon;
            const isActive = activeTab === tab.id;
            const badge =
              tab.id === 'sessions' && activeBookingsCount > 0
                ? activeBookingsCount
                : tab.id === 'mentor' && mentorActionCount > 0
                  ? mentorActionCount
                  : null;

            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => onSelectTab(tab.id)}
                className={`group flex shrink-0 items-center gap-2 border-b-2 px-3.5 py-2.5 text-sm font-semibold transition ${
                  isActive
                    ? 'border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400'
                    : 'border-transparent text-slate-600 hover:border-slate-300 hover:text-slate-900 dark:text-slate-400 dark:hover:border-slate-700 dark:hover:text-slate-200'
                }`}
              >
                <Icon className="h-4 w-4" />
                <span>{tab.label}</span>
                {badge !== null && (
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[11px] font-bold leading-none ${
                      isActive
                        ? 'bg-indigo-100 text-indigo-700 dark:bg-indigo-950 dark:text-indigo-300'
                        : 'bg-slate-100 text-slate-700 dark:bg-slate-800 dark:text-slate-300'
                    }`}
                  >
                    {badge}
                  </span>
                )}
              </button>
            );
          })}
        </nav>
      </div>
    </header>
  );
}
