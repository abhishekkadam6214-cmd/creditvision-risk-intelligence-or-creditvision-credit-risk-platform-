/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo } from 'react';
import {
  ArrowUpRight,
  Info,
  TrendingUp,
  RotateCcw,
  CheckCircle2,
} from 'lucide-react';
import {
  ActiveModuleId,
  LoanRecord,
  PortfolioFilterState,
  PortfolioKPIs,
} from '../types/credit';
import {
  calculateRecoveryAnalytics,
  LOAN_GRADES,
} from '../utils/analyticsEngine';
import {
  CurrencyCode,
  formatCurrency,
  formatCurrencyCompact,
} from '../utils/formatters';

interface RepaymentRecoveryViewProps {
  mode: 'repayment' | 'recovery';
  records: LoanRecord[];
  kpis: PortfolioKPIs;
  currency: CurrencyCode;
  onNavigateWithFilter: (
    module: ActiveModuleId,
    filterPatch?: Partial<PortfolioFilterState>
  ) => void;
  onSelectLoan: (loan: LoanRecord) => void;
}

export const RepaymentRecoveryView: React.FC<RepaymentRecoveryViewProps> = ({
  mode,
  records,
  kpis,
  currency,
  onNavigateWithFilter,
  onSelectLoan,
}) => {
  const recovery = useMemo(
    () => calculateRecoveryAnalytics(records),
    [records]
  );

  // Payment behaviour summary across all 12 monthly billing cycles
  const paymentBehaviourStats = useMemo(() => {
    let totalInstallments = 0;
    let onTimeCount = 0;
    let partialCount = 0;
    let missedCount = 0;

    for (const r of records) {
      for (const m of r.repayment_history) {
        if (m.scheduledAmount > 0) {
          totalInstallments++;
          if (m.status === 'On Time') onTimeCount++;
          else if (m.status === 'Partial') partialCount++;
          else missedCount++;
        }
      }
    }

    const denom = totalInstallments || 1;
    return {
      totalInstallments,
      onTimeCount,
      onTimePct: Number(((onTimeCount / denom) * 100).toFixed(1)),
      partialCount,
      partialPct: Number(((partialCount / denom) * 100).toFixed(1)),
      missedCount,
      missedPct: Number(((missedCount / denom) * 100).toFixed(1)),
    };
  }, [records]);

  const defaultedLoans = useMemo(
    () =>
      records
        .filter((r) => r.default_indicator === 1)
        .sort((a, b) => b.recovery_amount - a.recovery_amount),
    [records]
  );

  if (mode === 'recovery') {
    return (
      <div className="space-y-6">
        {/* Page 8 Header: Recovery Analytics */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <div className="text-[11px] font-semibold uppercase tracking-wider text-[#0D9488] mb-1">
                PAYMENT PERFORMANCE · PAGE 8 RECOVERY ANALYTICS
              </div>
              <h1 className="text-2xl font-bold text-[#0F172A] tracking-tight">
                Post-Default Recovery & Collection Performance
              </h1>
              <p className="text-sm text-slate-600 mt-0.5">
                Tracks cash and collateral recoveries across{' '}
                <span className="font-mono font-semibold text-slate-900">
                  {recovery.defaultedLoanCount}
                </span>{' '}
                defaulted (90+ DPD) facilities.
              </p>
            </div>

            <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-700 font-mono">
              <div className="font-sans font-semibold text-slate-900 mb-0.5">
                Standard Recovery Formula:
              </div>
              Recovery Rate = Amount Recovered / Eligible Outstanding Amount
            </div>
          </div>
        </div>

        {/* Recovery KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
            <div className="text-xs font-semibold text-slate-500">
              1. Amount Recovered (Gross)
            </div>
            <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-[#0D9488]">
              {formatCurrencyCompact(recovery.totalRecoveredAmount, currency)}
            </div>
            <div className="mt-1 text-xs text-slate-500 font-mono">
              Net of fees:{' '}
              {formatCurrencyCompact(recovery.totalNetRecoveredAmount, currency)}
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
            <div className="text-xs font-semibold text-slate-500">
              2. Eligible Default Exposure
            </div>
            <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-[#0F172A]">
              {formatCurrencyCompact(recovery.totalEligibleExposure, currency)}
            </div>
            <div className="mt-1 text-xs text-slate-500">
              Across {recovery.defaultedLoanCount} defaulted loans
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
            <div className="text-xs font-semibold text-slate-500">
              3. Overall Recovery Rate
            </div>
            <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-[#1D4ED8]">
              {recovery.overallRecoveryRate}%
            </div>
            <div className="mt-1 text-xs text-slate-500">
              Recovered / Eligible Default Exposure
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
            <div className="text-xs font-semibold text-slate-500">
              4. Unrecovered Loss Exposure
            </div>
            <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-red-700">
              {formatCurrencyCompact(recovery.unrecoveredExposure, currency)}
            </div>
            <div className="mt-1 text-xs text-slate-500">
              Remaining workout balance
            </div>
          </div>
        </div>

        {/* Recovery by Grade & Recovery by Purpose */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Recovery by Loan Grade */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
            <h2 className="text-base font-bold text-[#0F172A] mb-1">
              1. Recovery Rate by Loan Grade (A–G)
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              Higher-grade commercial facilities with stronger collateral coverage achieve higher post-default recovery rates.
            </p>

            <div className="space-y-3">
              {recovery.byGrade.map((g) => (
                <div key={g.grade} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">
                      Grade {g.grade} ({g.defaultCount} defaulted loans)
                    </span>
                    <span className="font-mono tabular-nums text-slate-600">
                      Recovered:{' '}
                      <strong className="text-[#0D9488]">
                        {formatCurrencyCompact(g.recoveredAmount, currency)}
                      </strong>{' '}
                      / {formatCurrencyCompact(g.eligibleExposure, currency)} (
                      <strong className="text-slate-900">
                        {g.recoveryRate}%
                      </strong>
                      )
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#0D9488] rounded-full"
                      style={{ width: `${Math.min(100, g.recoveryRate)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Recovery by Loan Purpose */}
          <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
            <h2 className="text-base font-bold text-[#0F172A] mb-1">
              2. Recovery Rate by Loan Purpose
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              Secured Commercial Real Estate and Equipment/Auto facilities exhibit higher recovery realization than Personal Unsecured loans.
            </p>

            <div className="space-y-3">
              {recovery.byPurpose.map((p) => (
                <div key={p.purpose} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">
                      {p.purpose} ({p.defaultCount} defaults)
                    </span>
                    <span className="font-mono tabular-nums text-slate-600">
                      <strong className="text-[#1D4ED8]">
                        {formatCurrencyCompact(p.recoveredAmount, currency)}
                      </strong>{' '}
                      ({p.recoveryRate}%)
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#1D4ED8] rounded-full"
                      style={{ width: `${Math.min(100, p.recoveryRate)}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Defaulted Facilities Workout Ledger */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="text-base font-bold text-[#0F172A]">
                3. Post-Default Recovery Workout Ledger (Top 15 Defaulted Facilities)
              </h2>
              <p className="text-xs text-slate-500">
                Click any facility row to inspect its 12-month repayment history and collateral coverage ratio.
              </p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 bg-slate-50">
                  <th className="py-2.5 px-3 font-semibold">Loan ID</th>
                  <th className="py-2.5 px-3 font-semibold">Borrower (Anonymized)</th>
                  <th className="py-2.5 px-3 font-semibold">Grade / Purpose</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Eligible Exposure</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Amount Recovered</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Recovery Rate</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Collateral Ratio</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {defaultedLoans.slice(0, 15).map((loan) => (
                  <tr
                    key={loan.loan_id}
                    onClick={() => onSelectLoan(loan)}
                    className="hover:bg-slate-50 cursor-pointer"
                  >
                    <td className="py-2.5 px-3 font-mono font-semibold text-[#1D4ED8]">
                      {loan.loan_id}
                    </td>
                    <td className="py-2.5 px-3 font-mono text-slate-700">
                      {loan.anonymized_borrower_id}
                    </td>
                    <td className="py-2.5 px-3">
                      <span className="font-mono font-bold text-slate-900 mr-1.5">
                        [{loan.loan_grade}]
                      </span>
                      <span className="text-slate-600">{loan.loan_type}</span>
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-900">
                      {formatCurrency(loan.eligible_recovery_balance, currency)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-[#0D9488]">
                      {formatCurrency(loan.recovery_amount, currency)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-slate-900">
                      {loan.recovery_rate}%
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600">
                      {loan.collateral_coverage_ratio}x
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    );
  }

  // Mode === 'repayment' (Page 7: Repayment & Payment Analytics)
  return (
    <div className="space-y-6">
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-[#1D4ED8] mb-1">
          PAYMENT PERFORMANCE · PAGE 7 REPAYMENT & PAYMENT ANALYTICS
        </div>
        <h1 className="text-2xl font-bold text-[#0F172A] tracking-tight">
          Repayment Performance & Installment Behaviour Analytics
        </h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Analyses 12-month scheduled vs. actual paid installments, payment statuses (On-Time, Partial, Missed), and cumulative repayment velocity across {records.length} facilities.
        </p>
      </div>

      {/* KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <div className="text-xs font-semibold text-slate-500">
            Cumulative Scheduled Billed
          </div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-[#0F172A]">
            {formatCurrencyCompact(kpis.totalScheduledToDate, currency)}
          </div>
          <div className="mt-1 text-xs text-slate-500 font-mono">
            {formatCurrency(kpis.totalScheduledToDate, currency)}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <div className="text-xs font-semibold text-slate-500">
            Cumulative Repaid Amount
          </div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-emerald-700">
            {formatCurrencyCompact(kpis.totalRepaidAmount, currency)}
          </div>
          <div className="mt-1 text-xs text-slate-500 font-mono">
            Repayment Rate: {kpis.overallRepaymentRate}%
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <div className="text-xs font-semibold text-slate-500">
            On-Time Installment Share (12M)
          </div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-[#1D4ED8]">
            {paymentBehaviourStats.onTimePct}%
          </div>
          <div className="mt-1 text-xs text-slate-500 font-mono">
            {paymentBehaviourStats.onTimeCount.toLocaleString()} of{' '}
            {paymentBehaviourStats.totalInstallments.toLocaleString()} cycles
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <div className="text-xs font-semibold text-slate-500">
            Partial & Missed Installments
          </div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-amber-700">
            {(
              paymentBehaviourStats.partialPct + paymentBehaviourStats.missedPct
            ).toFixed(1)}
            %
          </div>
          <div className="mt-1 text-xs text-slate-500 font-mono">
            Partial: {paymentBehaviourStats.partialCount} · Missed:{' '}
            {paymentBehaviourStats.missedCount}
          </div>
        </div>
      </div>

      {/* 12-Month Repayment Velocity Table & Visual */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
        <h2 className="text-base font-bold text-[#0F172A] mb-1">
          12-Month Scheduled vs. Actual Repayment Trend
        </h2>
        <p className="text-xs text-slate-500 mb-4">
          Monthly billing cycle collection efficiency across all active facilities from 2025-12 through 2026-11.
        </p>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 bg-slate-50">
                <th className="py-2.5 px-3 font-semibold">Billing Month</th>
                <th className="py-2.5 px-3 font-semibold text-right">Scheduled Billed</th>
                <th className="py-2.5 px-3 font-semibold text-right">Actual Paid</th>
                <th className="py-2.5 px-3 font-semibold text-right">Monthly Shortfall</th>
                <th className="py-2.5 px-3 font-semibold text-right">Collection Efficiency</th>
                <th className="py-2.5 px-3 font-semibold w-40">Efficiency Bar</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {kpis.monthlyTrends.map((m) => (
                <tr key={m.month} className="hover:bg-slate-50">
                  <td className="py-2.5 px-3 font-mono font-semibold text-slate-900">
                    {m.month}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                    {formatCurrencyCompact(m.scheduledTotal, currency)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-emerald-700">
                    {formatCurrencyCompact(m.repaidTotal, currency)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-red-700">
                    {formatCurrencyCompact(m.overdueExposure, currency)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-slate-900">
                    {m.repaymentRate}%
                  </td>
                  <td className="py-2.5 px-3">
                    <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#0D9488] rounded-full"
                        style={{ width: `${Math.min(100, m.repaymentRate)}%` }}
                      />
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
