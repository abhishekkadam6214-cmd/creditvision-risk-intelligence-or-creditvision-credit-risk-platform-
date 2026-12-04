/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo } from 'react';
import {
  AlertOctagon,
  ArrowUpRight,
  Info,
} from 'lucide-react';
import {
  ActiveModuleId,
  DPDBucketSummary,
  LoanRecord,
  LoanTypeDelinquencySummary,
  PortfolioFilterState,
  PortfolioKPIs,
  SegmentMetricSummary,
} from '../types/credit';
import { calculateGradeAnalytics } from '../utils/analyticsEngine';
import {
  CurrencyCode,
  formatCurrency,
  formatCurrencyCompact,
} from '../utils/formatters';

interface DelinquencyAnalysisViewProps {
  kpis: PortfolioKPIs;
  dpdBuckets: DPDBucketSummary[];
  loanTypeBreakdown: LoanTypeDelinquencySummary[];
  segments: SegmentMetricSummary[];
  allRecords: LoanRecord[];
  currency?: CurrencyCode;
  onNavigateWithFilter: (
    module: ActiveModuleId,
    filterPatch?: Partial<PortfolioFilterState>
  ) => void;
  onSelectLoan: (loan: LoanRecord) => void;
}

export const DelinquencyAnalysisView: React.FC<
  DelinquencyAnalysisViewProps
> = ({
  kpis,
  dpdBuckets,
  loanTypeBreakdown,
  segments,
  allRecords,
  currency = 'INR',
  onNavigateWithFilter,
  onSelectLoan,
}) => {
  const grades = useMemo(
    () => calculateGradeAnalytics(allRecords),
    [allRecords]
  );

  const topDelinquentLoans = useMemo(
    () =>
      allRecords
        .filter((r) => r.days_past_due >= 30)
        .sort((a, b) => b.overdue_amount - a.overdue_amount)
        .slice(0, 10),
    [allRecords]
  );

  return (
    <div className="space-y-6">
      {/* Page 6 Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#1D4ED8] mb-1">
              RISK INTELLIGENCE · PAGE 6 DELINQUENCY & DPD AGING ANALYSIS
            </div>
            <h1 className="text-2xl font-bold text-[#0F172A] tracking-tight">
              Days-Past-Due (DPD) Aging, PAR30 & Delinquency Cohort Analysis
            </h1>
            <p className="text-sm text-slate-600 mt-0.5">
              Evaluates overdue accounts across explicit DPD categories (0, 1–29, 30–59, 60–89, 90+ DPD) and compares delinquency across loan grades, purposes, and borrower segments.
            </p>
          </div>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg max-w-md text-xs text-slate-600 flex items-start gap-2">
            <Info className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-slate-900">
                Explicit Category Definition:
              </span>{' '}
              Delinquency (30+ DPD) is tracked distinctly from Default / Non-Accrual (90+ DPD). Grace period accounts (1–29 DPD) are monitored separately.
            </div>
          </div>
        </div>
      </div>

      {/* Delinquency KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <div className="text-xs font-semibold text-slate-500">
            Delinquent Loans (30+ DPD)
          </div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-amber-700">
            {kpis.delinquentAccountCount} ({kpis.delinquencyRateByCount}%)
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Includes 30–59, 60–89, and 90+ DPD
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <div className="text-xs font-semibold text-slate-500">
            Portfolio-at-Risk 30+ (PAR30)
          </div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-[#0F172A]">
            {kpis.par30Rate}%
          </div>
          <div className="mt-1 text-xs text-slate-500 font-mono">
            Exposure: {formatCurrencyCompact(kpis.par30Amount, currency)}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <div className="text-xs font-semibold text-slate-500">
            Total Overdue Arrears
          </div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-red-700">
            {formatCurrencyCompact(kpis.totalOverdueAmount, currency)}
          </div>
          <div className="mt-1 text-xs text-slate-500 font-mono">
            {formatCurrency(kpis.totalOverdueAmount, currency)}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <div className="text-xs font-semibold text-slate-500">
            Non-Accrual / Default (90+ DPD)
          </div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-red-700">
            {kpis.defaultedLoanCount} ({kpis.defaultRateByCount}%)
          </div>
          <div className="mt-1 text-xs text-slate-500 font-mono">
            PAR90: {kpis.par90Rate}%
          </div>
        </div>
      </div>

      {/* 1. DPD Aging Bucket Schedule */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
        <h2 className="text-base font-bold text-[#0F172A] mb-1">
          1. Days-Past-Due (DPD) Aging Bucket Distribution
        </h2>
        <p className="text-xs text-slate-500 mb-4">
          Reconciles all {kpis.totalLoans} facilities across explicit DPD buckets with outstanding exposure and overdue installment arrears.
        </p>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 bg-slate-50">
                <th className="py-2.5 px-3 font-semibold">DPD Aging Category</th>
                <th className="py-2.5 px-3 font-semibold text-right">Loan Count</th>
                <th className="py-2.5 px-3 font-semibold text-right">Share of Loans</th>
                <th className="py-2.5 px-3 font-semibold text-right">Outstanding Exposure</th>
                <th className="py-2.5 px-3 font-semibold text-right">Share of Exposure</th>
                <th className="py-2.5 px-3 font-semibold text-right">Overdue Arrears</th>
                <th className="py-2.5 px-3 font-semibold text-right">Avg Credit Score</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {dpdBuckets.map((b) => (
                <tr key={b.bucket} className="hover:bg-slate-50">
                  <td className="py-2.5 px-3 font-bold text-[#0F172A]">
                    {b.bucket}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                    {b.loanCount}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                    {b.shareOfLoans}%
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                    {formatCurrencyCompact(b.outstandingExposure, currency)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                    {b.shareOfExposure}%
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-red-700 font-semibold">
                    {formatCurrencyCompact(b.overdueAmount, currency)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                    {b.avgCreditScore}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* 2. Delinquency by Loan Grade & Delinquency by Borrower Segment */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Delinquency by Grade */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
          <h2 className="text-base font-bold text-[#0F172A] mb-1">
            2. Delinquency (30+ DPD) & Overdue by Loan Grade
          </h2>
          <p className="text-xs text-slate-500 mb-4">
            Click any grade to filter the Data Explorer to delinquent loans in that grade.
          </p>

          <div className="space-y-3">
            {grades.map((g) => (
              <div
                key={g.grade}
                onClick={() =>
                  onNavigateWithFilter('portfolio', {
                    loanGrade: g.grade,
                    onlyDelinquent: true,
                  })
                }
                className="space-y-1 cursor-pointer group"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800 group-hover:text-[#1D4ED8]">
                    Grade {g.grade} ({g.delinquentCount} of {g.loanCount} loans 30+ DPD)
                  </span>
                  <span className="font-mono tabular-nums text-slate-700">
                    <strong className="text-amber-700">
                      {g.delinquencyRate}%
                    </strong>{' '}
                    · Overdue: {formatCurrencyCompact(g.overdueAmount, currency)}
                  </span>
                </div>
                <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-amber-500 rounded-full"
                    style={{ width: `${Math.min(100, g.delinquencyRate)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Delinquency by Segment */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
          <h2 className="text-base font-bold text-[#0F172A] mb-1">
            3. Overdue Arrears Contribution by Borrower Segment
          </h2>
          <p className="text-xs text-slate-500 mb-4">
            Identifies the borrower segments contributing most to total portfolio overdue balances.
          </p>

          <div className="space-y-3">
            {segments.map((seg) => (
              <div
                key={seg.segment}
                onClick={() =>
                  onNavigateWithFilter('portfolio', {
                    customerSegment: seg.segment,
                    onlyDelinquent: true,
                  })
                }
                className="space-y-1 cursor-pointer group"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800 group-hover:text-[#1D4ED8]">
                    {seg.segment} ({seg.delinquentCount} delinquent)
                  </span>
                  <span className="font-mono tabular-nums text-slate-700">
                    <strong className="text-red-700">
                      {formatCurrencyCompact(seg.overdueBalance, currency)}
                    </strong>{' '}
                    ({seg.shareOfOverdue}% of overdue)
                  </span>
                </div>
                <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-red-600 rounded-full"
                    style={{ width: `${Math.min(100, seg.shareOfOverdue)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* 4. Top Delinquent Accounts Ledger */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
        <h2 className="text-base font-bold text-[#0F172A] mb-1">
          4. Highest Overdue Delinquent Accounts (30+ DPD)
        </h2>
        <p className="text-xs text-slate-500 mb-4">
          Click any facility to inspect its 12-month repayment schedule.
        </p>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 bg-slate-50">
                <th className="py-2.5 px-3 font-semibold">Loan ID</th>
                <th className="py-2.5 px-3 font-semibold">Borrower Token</th>
                <th className="py-2.5 px-3 font-semibold">Segment / Grade</th>
                <th className="py-2.5 px-3 font-semibold text-right">DPD</th>
                <th className="py-2.5 px-3 font-semibold text-right">Overdue Arrears</th>
                <th className="py-2.5 px-3 font-semibold text-right">Outstanding Exposure</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {topDelinquentLoans.map((loan) => (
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
                    <span className="font-mono font-bold mr-1">
                      [{loan.loan_grade}]
                    </span>
                    {loan.customer_segment}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-bold text-red-700">
                    {loan.days_past_due}d
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-semibold text-red-700">
                    {formatCurrency(loan.overdue_amount, currency)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-slate-900">
                    {formatCurrency(loan.outstanding_balance, currency)}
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
