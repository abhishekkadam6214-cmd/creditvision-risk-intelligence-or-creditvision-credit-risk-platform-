/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  BarChart3,
  ArrowUpRight,
  RotateCcw,
  Filter,
} from 'lucide-react';
import {
  ActiveModuleId,
  LoanGrade,
  LoanRecord,
  LoanType,
  PortfolioFilterState,
} from '../types/credit';
import {
  calculateGradeAnalytics,
  calculateHistogramBins,
  calculatePortfolioKPIs,
  calculatePurposeAnalytics,
  LOAN_GRADES,
  LOAN_PURPOSES,
} from '../utils/analyticsEngine';
import {
  CurrencyCode,
  formatCurrency,
  formatCurrencyCompact,
} from '../utils/formatters';

interface LoanAnalyticsViewProps {
  records: LoanRecord[];
  currency: CurrencyCode;
  onNavigateWithFilter: (
    module: ActiveModuleId,
    filterPatch?: Partial<PortfolioFilterState>
  ) => void;
}

export const LoanAnalyticsView: React.FC<LoanAnalyticsViewProps> = ({
  records,
  currency,
  onNavigateWithFilter,
}) => {
  const [selectedGrade, setSelectedGrade] = useState<LoanGrade | 'ALL'>('ALL');
  const [selectedPurpose, setSelectedPurpose] = useState<LoanType | 'ALL'>('ALL');
  const [selectedTerm, setSelectedTerm] = useState<number | 'ALL'>('ALL');

  const scopedRecords = useMemo(() => {
    return records.filter((r) => {
      if (selectedGrade !== 'ALL' && r.loan_grade !== selectedGrade)
        return false;
      if (selectedPurpose !== 'ALL' && r.loan_type !== selectedPurpose)
        return false;
      if (selectedTerm !== 'ALL' && r.tenure_months !== selectedTerm)
        return false;
      return true;
    });
  }, [records, selectedGrade, selectedPurpose, selectedTerm]);

  const kpis = useMemo(
    () => calculatePortfolioKPIs(scopedRecords),
    [scopedRecords]
  );
  const histograms = useMemo(
    () => calculateHistogramBins(scopedRecords, currency),
    [scopedRecords, currency]
  );
  const grades = useMemo(
    () => calculateGradeAnalytics(scopedRecords),
    [scopedRecords]
  );
  const purposes = useMemo(
    () => calculatePurposeAnalytics(scopedRecords),
    [scopedRecords]
  );

  const maxAmtCount = Math.max(
    ...histograms.loanAmountBins.map((b) => b.count),
    1
  );
  const maxRateCount = Math.max(
    ...histograms.interestRateBins.map((b) => b.count),
    1
  );
  const maxTermCount = Math.max(
    ...histograms.termDistribution.map((b) => b.count),
    1
  );

  return (
    <div className="space-y-6">
      {/* Page 2 Header & Filters */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#1D4ED8] mb-1">
              LENDING ANALYTICS · PAGE 2 WORKSPACE
            </div>
            <h1 className="text-2xl font-bold text-[#0F172A] tracking-tight">
              Loan Analytics & Origination Distributions
            </h1>
            <p className="text-sm text-slate-600 mt-0.5">
              Granular distribution analysis of loan principals, interest rate pricing, credit grades, terms, and lending purposes.
            </p>
          </div>

          <button
            onClick={() =>
              onNavigateWithFilter('portfolio', {
                loanGrade: selectedGrade,
                loanType: selectedPurpose,
                tenureMonths: selectedTerm,
              })
            }
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E3A8A] rounded-lg transition-colors self-start lg:self-auto cursor-pointer"
          >
            <span>Inspect {scopedRecords.length} Matching Loans</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="pt-4 grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Filter by Loan Grade
            </label>
            <select
              value={selectedGrade}
              onChange={(e) =>
                setSelectedGrade(e.target.value as LoanGrade | 'ALL')
              }
              className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg"
            >
              <option value="ALL">All Grades (A–G)</option>
              {LOAN_GRADES.map((g) => (
                <option key={g} value={g}>
                  Grade {g}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Filter by Loan Purpose
            </label>
            <select
              value={selectedPurpose}
              onChange={(e) =>
                setSelectedPurpose(e.target.value as LoanType | 'ALL')
              }
              className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg"
            >
              <option value="ALL">All Lending Purposes</option>
              {LOAN_PURPOSES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Filter by Loan Term (Months)
            </label>
            <select
              value={selectedTerm}
              onChange={(e) =>
                setSelectedTerm(
                  e.target.value === 'ALL' ? 'ALL' : Number(e.target.value)
                )
              }
              className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg"
            >
              <option value="ALL">All Tenures (12–84 Mos)</option>
              {[12, 24, 36, 48, 60, 84].map((t) => (
                <option key={t} value={t}>
                  {t} Months
                </option>
              ))}
            </select>
          </div>

          <button
            onClick={() => {
              setSelectedGrade('ALL');
              setSelectedPurpose('ALL');
              setSelectedTerm('ALL');
            }}
            className="flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset Analytics Filters</span>
          </button>
        </div>
      </div>

      {/* Summary KPI Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <div className="text-xs font-semibold text-slate-500">Loan Count</div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-[#0F172A]">
            {kpis.totalLoans.toLocaleString()}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Active: {kpis.activeLoans} · Defaulted: {kpis.defaultedLoanCount}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <div className="text-xs font-semibold text-slate-500">
            Total Principal Originated
          </div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-[#0F172A]">
            {formatCurrencyCompact(kpis.totalPrincipalAmount, currency)}
          </div>
          <div className="mt-1 text-xs text-slate-500 font-mono">
            {formatCurrency(kpis.totalPrincipalAmount, currency)}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <div className="text-xs font-semibold text-slate-500">
            Average Loan Amount
          </div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-[#1D4ED8]">
            {formatCurrencyCompact(kpis.averageLoanAmount, currency)}
          </div>
          <div className="mt-1 text-xs text-slate-500 font-mono">
            Exact: {formatCurrency(kpis.averageLoanAmount, currency)}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <div className="text-xs font-semibold text-slate-500">
            Weighted Avg Interest Rate
          </div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-[#0D9488]">
            {kpis.weightedAvgInterestRate}%
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Avg DTI: {kpis.avgDebtToIncome}% · Score: {kpis.avgCreditScore}
          </div>
        </div>
      </div>

      {/* Histograms Row: Loan Amount Histogram & Interest Rate Histogram */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* 1. Loan Amount Histogram */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
          <div className="flex items-center justify-between mb-1">
            <h2 className="text-base font-bold text-[#0F172A]">
              1. Loan Amount Histogram
            </h2>
            <span className="text-xs font-mono text-slate-500">
              Principal Ticket Bins
            </span>
          </div>
          <p className="text-xs text-slate-500 mb-4">
            Click any ticket-size bin to filter the Data Explorer to that principal range.
          </p>

          <div className="space-y-3">
            {histograms.loanAmountBins.map((bin) => {
              const w = Math.max(4, Math.round((bin.count / maxAmtCount) * 100));
              return (
                <div
                  key={bin.label}
                  onClick={() =>
                    onNavigateWithFilter('portfolio', {
                      minAmount: bin.min,
                      maxAmount:
                        bin.max === Infinity ? 10_00_00_000 : bin.max,
                    })
                  }
                  className="space-y-1 cursor-pointer group"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800 group-hover:text-[#1D4ED8]">
                      {bin.label}
                    </span>
                    <span className="font-mono tabular-nums text-slate-600">
                      <strong className="text-slate-900">{bin.count}</strong>{' '}
                      loans ({bin.shareOfLoans}%) · Exposure:{' '}
                      {formatCurrencyCompact(bin.totalExposure, currency)}
                    </span>
                  </div>
                  <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#1D4ED8] group-hover:bg-[#0D9488] rounded-full transition-all"
                      style={{ width: `${w}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 2. Interest Rate Histogram */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
          <div className="flex items-center justify-between mb-1">
            <h2 className="text-base font-bold text-[#0F172A]">
              2. Interest Rate Distribution Histogram
            </h2>
            <span className="text-xs font-mono text-slate-500">
              Annualized Coupon (%)
            </span>
          </div>
          <p className="text-xs text-slate-500 mb-4">
            Distribution of originated loans across annual interest rate tiers and corresponding default rates.
          </p>

          <div className="space-y-3">
            {histograms.interestRateBins.map((bin) => {
              const w = Math.max(
                4,
                Math.round((bin.count / maxRateCount) * 100)
              );
              return (
                <div key={bin.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800">
                      {bin.label} APR
                    </span>
                    <span className="font-mono tabular-nums text-slate-600">
                      <strong className="text-slate-900">{bin.count}</strong>{' '}
                      loans ({bin.shareOfLoans}%) · Default:{' '}
                      <span className="text-red-700 font-semibold">
                        {bin.defaultRate}%
                      </span>
                    </span>
                  </div>
                  <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#0D9488] rounded-full"
                      style={{ width: `${w}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Row 2: Loan Term Distribution & Grade vs Purpose Comparison */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* 3. Loan Term Distribution (5 cols) */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
          <div className="flex items-center justify-between mb-1">
            <h2 className="text-base font-bold text-[#0F172A]">
              3. Loan Term Distribution (Months)
            </h2>
            <span className="text-xs font-mono text-slate-500">
              12 to 84 Mos
            </span>
          </div>
          <p className="text-xs text-slate-500 mb-4">
            Click any maturity term to filter the portfolio ledger.
          </p>

          <div className="space-y-3">
            {histograms.termDistribution.map((t) => {
              const w = Math.max(
                4,
                Math.round((t.count / maxTermCount) * 100)
              );
              return (
                <div
                  key={t.tenureMonths}
                  onClick={() =>
                    onNavigateWithFilter('portfolio', {
                      tenureMonths: t.tenureMonths,
                    })
                  }
                  className="space-y-1 cursor-pointer group"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-800 group-hover:text-[#1D4ED8]">
                      {t.label} Term
                    </span>
                    <span className="font-mono tabular-nums text-slate-600">
                      <strong className="text-slate-900">{t.count}</strong> (
                      {t.shareOfLoans}%) · Default: {t.defaultRate}%
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#1E3A8A] rounded-full"
                      style={{ width: `${w}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 4. Loan Purpose & Grade Comparison Table (7 cols) */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
          <div className="flex items-center justify-between mb-1">
            <h2 className="text-base font-bold text-[#0F172A]">
              4. Loan Purpose & Pricing Comparison Matrix
            </h2>
            <span className="text-xs font-mono text-slate-500">
              Calculated from {scopedRecords.length} loans
            </span>
          </div>
          <p className="text-xs text-slate-500 mb-4">
            Compares total principal, active exposure, average loan size, average interest rate, and delinquency across lending purposes.
          </p>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 font-semibold">Purpose</th>
                  <th className="py-2 font-semibold text-right">Count</th>
                  <th className="py-2 font-semibold text-right">Total Principal</th>
                  <th className="py-2 font-semibold text-right">Avg Ticket</th>
                  <th className="py-2 font-semibold text-right">Avg Rate</th>
                  <th className="py-2 font-semibold text-right">Delinq (30+)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {purposes.map((p) => (
                  <tr
                    key={p.purpose}
                    onClick={() =>
                      onNavigateWithFilter('portfolio', { loanType: p.purpose })
                    }
                    className="hover:bg-slate-50 cursor-pointer"
                  >
                    <td className="py-2.5 font-semibold text-slate-900">
                      {p.purpose}
                    </td>
                    <td className="py-2.5 text-right font-mono tabular-nums">
                      {p.loanCount}
                    </td>
                    <td className="py-2.5 text-right font-mono tabular-nums font-medium">
                      {formatCurrencyCompact(p.totalPrincipal, currency)}
                    </td>
                    <td className="py-2.5 text-right font-mono tabular-nums text-slate-600">
                      {formatCurrencyCompact(p.averageLoanAmount, currency)}
                    </td>
                    <td className="py-2.5 text-right font-mono tabular-nums text-[#1D4ED8] font-semibold">
                      {p.avgInterestRate}%
                    </td>
                    <td className="py-2.5 text-right font-mono tabular-nums text-amber-700 font-semibold">
                      {p.delinquencyRate}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
