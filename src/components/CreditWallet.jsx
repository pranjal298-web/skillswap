import React from 'react';
import {
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  Coins,
  Download,
  Gift,
  RotateCcw,
  ShieldCheck,
} from 'lucide-react';
import {
  buildLedgerCsv,
  formatDateTime,
  getMemberLedger,
  getMemberLedgerSummary,
} from '../engine/skillSwapEngine.js';

const TYPE_CONFIG = {
  'Starting Bonus': {
    badge: 'bg-indigo-50 text-indigo-700 border-indigo-200 dark:bg-indigo-950/60 dark:text-indigo-300 dark:border-indigo-800',
    icon: Gift,
  },
  Booking: {
    badge: 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800',
    icon: ArrowUpRight,
  },
  Refund: {
    badge: 'bg-amber-50 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800',
    icon: RotateCcw,
  },
  Earning: {
    badge: 'bg-emerald-50 text-emerald-700 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800',
    icon: ArrowDownLeft,
  },
};

export default function CreditWallet({ state, activeMember, onNotify }) {
  const summary = getMemberLedgerSummary(state, activeMember.id);
  const ledger = getMemberLedger(state, activeMember.id);

  function handleExportCsv() {
    const csv = buildLedgerCsv(ledger, activeMember.fullName);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `skillswap-ledger-${activeMember.id}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
    onNotify('success', `Exported ${ledger.length} ledger entries for ${activeMember.name} as CSV.`);
  }

  return (
    <div className="space-y-6">
      {/* Top Wallet Summary */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-indigo-200 bg-gradient-to-br from-indigo-600 to-violet-700 p-5 text-white shadow-sm sm:col-span-2 lg:col-span-1">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-indigo-100">
              Live Credit Balance
            </span>
            <Coins className="h-5 w-5 text-amber-300" />
          </div>
          <div className="mt-2 font-mono text-3xl font-extrabold">{summary.balance}</div>
          <p className="mt-1 text-xs text-indigo-100">
            Account: {activeMember.fullName}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Total Earned
          </span>
          <div className="mt-2 font-mono text-2xl font-bold text-emerald-600 dark:text-emerald-400">
            +{summary.totalEarned}
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            From completed mentor sessions
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
            Total Spent
          </span>
          <div className="mt-2 font-mono text-2xl font-bold text-rose-600 dark:text-rose-400">
            -{summary.totalSpent}
          </div>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Refunds received: +{summary.totalRefunded}
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm dark:border-slate-800 dark:bg-slate-900">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold uppercase tracking-wider text-slate-500 dark:text-slate-400">
              Ledger Integrity
            </span>
            <ShieldCheck className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
          </div>
          <div className="mt-2 flex items-center gap-1.5 text-sm font-bold text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 className="h-4 w-4" />
            <span>{summary.isIntegrityValid ? 'Verified' : 'Mismatch'}</span>
          </div>
          <p className="mt-1 font-mono text-xs text-slate-600 dark:text-slate-400">
            10 + ({summary.netTransactions >= 0 ? `+${summary.netTransactions}` : summary.netTransactions}) = {summary.balance}
          </p>
        </div>
      </section>

      {/* Transaction Ledger Table */}
      <section className="rounded-2xl border border-slate-200 bg-white shadow-sm dark:border-slate-800 dark:bg-slate-900">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-200 px-5 py-4 dark:border-slate-800">
          <div>
            <h2 className="text-lg font-bold text-slate-900 dark:text-white">
              Transaction Ledger
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Immutable audit trail for {activeMember.fullName} ({ledger.length} entries)
            </p>
          </div>
          <button
            type="button"
            onClick={handleExportCsv}
            className="flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200 dark:hover:bg-slate-700"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export Ledger CSV</span>
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 bg-slate-50/70 text-xs font-bold uppercase tracking-wider text-slate-500 dark:border-slate-800 dark:bg-slate-800/50 dark:text-slate-400">
                <th className="px-5 py-3">Date / Time</th>
                <th className="px-5 py-3">Type</th>
                <th className="px-5 py-3">Related ID</th>
                <th className="px-5 py-3">Details</th>
                <th className="px-5 py-3 text-right">Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {ledger.map((entry) => {
                const cfg = TYPE_CONFIG[entry.type] || TYPE_CONFIG.Booking;
                const Icon = cfg.icon;
                const isPositive = entry.amount > 0;
                const isZero = entry.amount === 0;

                return (
                  <tr
                    key={entry.id}
                    className="transition hover:bg-slate-50/60 dark:hover:bg-slate-800/40"
                  >
                    <td className="whitespace-nowrap px-5 py-3.5 text-xs text-slate-600 dark:text-slate-300">
                      {formatDateTime(entry.timestamp)}
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5">
                      <span
                        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold ${cfg.badge}`}
                      >
                        <Icon className="h-3.5 w-3.5" />
                        {entry.type}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs font-semibold text-slate-700 dark:text-slate-300">
                      {entry.relatedId}
                    </td>
                    <td className="px-5 py-3.5 text-xs text-slate-600 dark:text-slate-400">
                      {entry.note}
                    </td>
                    <td
                      className={`whitespace-nowrap px-5 py-3.5 text-right font-mono text-sm font-bold ${
                        isPositive
                          ? 'text-emerald-600 dark:text-emerald-400'
                          : isZero
                            ? 'text-slate-500 dark:text-slate-400'
                            : 'text-rose-600 dark:text-rose-400'
                      }`}
                    >
                      {isPositive ? `+${entry.amount}` : entry.amount}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
