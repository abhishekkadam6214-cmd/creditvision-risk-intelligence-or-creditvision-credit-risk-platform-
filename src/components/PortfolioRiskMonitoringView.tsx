/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  ShieldAlert,
  ArrowUpRight,
  Info,
  Eye,
  Sliders,
} from 'lucide-react';
import {
  ActiveModuleId,
  LoanRecord,
  LogisticModelEvaluation,
  PortfolioFilterState,
  PortfolioKPIs,
} from '../types/credit';
import {
  calculateGradeAnalytics,
  calculateHistogramBins,
  calculatePurposeAnalytics,
  calculateSegmentMetrics,
} from '../utils/analyticsEngine';
import {
  CurrencyCode,
  formatCurrency,
  formatCurrencyCompact,
} from '../utils/formatters';

interface PortfolioRiskMonitoringViewProps {
  kpis: PortfolioKPIs;
  mlSummary: {
    evaluation: LogisticModelEvaluation;
    divergenceRecords: LoanRecord[];
    divergenceCount: number;
  };
  allRecords: LoanRecord[];
  currency?: CurrencyCode;
  onNavigateWithFilter: (
    module: ActiveModuleId,
    filterPatch?: Partial<PortfolioFilterState>
  ) => void;
  onSelectLoan: (loan: LoanRecord) => void;
}

export const PortfolioRiskMonitoringView: React.FC<
  PortfolioRiskMonitoringViewProps
> = ({
  kpis,
  mlSummary,
  allRecords,
  currency = 'INR',
  onNavigateWithFilter,
  onSelectLoan,
}) => {
  const [riskDimension, setRiskDimension] = useState<
    'grade' | 'purpose' | 'segment' | 'dti' | 'prior_default'
  >('grade');

  const grades = useMemo(
    () => calculateGradeAnalytics(allRecords),
    [allRecords]
  );
  const purposes = useMemo(
    () => calculatePurposeAnalytics(allRecords),
    [allRecords]
  );
  const segments = useMemo(
    () => calculateSegmentMetrics(allRecords),
    [allRecords]
  );
  const histograms = useMemo(
    () => calculateHistogramBins(allRecords, currency),
    [allRecords, currency]
  );

  // Build the structured Risk Analysis Table required by Section 10:
  // Columns: Segment | Loan Count | Default Count | Default Rate | Average Loan Amount | Total Exposure
  const structuredRiskRows = useMemo(() => {
    if (riskDimension === 'grade') {
      return grades.map((g) => ({
        segmentLabel: `Credit Grade ${g.grade}`,
        loanCount: g.loanCount,
        defaultCount: g.defaultCount,
        defaultRate: g.defaultRate,
        averageLoanAmount: g.averageLoanAmount,
        totalExposure: g.totalExposure,
        filterPatch: { loanGrade: g.grade } as Partial<PortfolioFilterState>,
      }));
    }
    if (riskDimension === 'purpose') {
      return purposes.map((p) => ({
        segmentLabel: p.purpose,
        loanCount: p.loanCount,
        defaultCount: p.defaultCount,
        defaultRate: p.defaultRate,
        averageLoanAmount: p.averageLoanAmount,
        totalExposure: p.totalExposure,
        filterPatch: { loanType: p.purpose } as Partial<PortfolioFilterState>,
      }));
    }
    if (riskDimension === 'segment') {
      return segments.map((s) => ({
        segmentLabel: s.segment,
        loanCount: s.loanCount,
        defaultCount: s.defaultCount,
        defaultRate: s.defaultRate,
        averageLoanAmount: s.avgLoanAmount,
        totalExposure: s.outstandingBalance,
        filterPatch: {
          customerSegment: s.segment,
        } as Partial<PortfolioFilterState>,
      }));
    }
    if (riskDimension === 'dti') {
      return histograms.dtiBins.map((b) => {
        const sub = allRecords.filter(
          (r) => r.debt_to_income >= b.min && r.debt_to_income < b.max
        );
        const avgLoan =
          sub.length > 0
            ? Math.round(
                sub.reduce((s, r) => s + r.principal_amount, 0) / sub.length
              )
            : 0;
        return {
          segmentLabel: `DTI Bracket: ${b.label}`,
          loanCount: b.count,
          defaultCount: b.defaultCount,
          defaultRate: b.defaultRate,
          averageLoanAmount: avgLoan,
          totalExposure: b.totalExposure,
          filterPatch: {
            minDTI: b.min,
            maxDTI: b.max === Infinity ? 100 : b.max,
          } as Partial<PortfolioFilterState>,
        };
      });
    }

    // prior_default
    const priorTrue = allRecords.filter((r) => r.previous_default);
    const priorFalse = allRecords.filter((r) => !r.previous_default);
    return [
      { label: 'Previous Bureau Default = YES', sub: priorTrue },
      { label: 'Previous Bureau Default = NO', sub: priorFalse },
    ].map((item) => {
      const n = item.sub.length;
      const def = item.sub.filter((r) => r.default_indicator === 1).length;
      const exp = item.sub.reduce((s, r) => s + r.outstanding_balance, 0);
      const prin = item.sub.reduce((s, r) => s + r.principal_amount, 0);
      return {
        segmentLabel: item.label,
        loanCount: n,
        defaultCount: def,
        defaultRate: n > 0 ? Number(((def / n) * 100).toFixed(2)) : 0,
        averageLoanAmount: n > 0 ? Math.round(prin / n) : 0,
        totalExposure: exp,
        filterPatch: {} as Partial<PortfolioFilterState>,
      };
    });
  }, [
    riskDimension,
    grades,
    purposes,
    segments,
    histograms.dtiBins,
    allRecords,
  ]);

  return (
    <div className="space-y-6">
      {/* Page 5 Header: Credit Risk Overview */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#1D4ED8] mb-1">
              RISK INTELLIGENCE · PAGE 5 CREDIT RISK OVERVIEW & MODEL GOVERNANCE
            </div>
            <h1 className="text-2xl font-bold text-[#0F172A] tracking-tight">
              Credit Risk Overview, Exposure Matrix & Dual Scoring Architecture
            </h1>
            <p className="text-sm text-slate-600 mt-0.5">
              Analyses default rate, default exposure, multi-dimensional risk tables, and explicitly separates Rule-Based Risk Categories from our trained 5-Factor Logistic PD Model.
            </p>
          </div>
        </div>
      </div>

      {/* Top Risk KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <div className="text-xs font-semibold text-slate-500">
            Portfolio Default Rate (Count)
          </div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-red-700">
            {kpis.defaultRateByCount}%
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {kpis.defaultedLoanCount} defaulted of {kpis.totalLoans} loans
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <div className="text-xs font-semibold text-slate-500">
            Default Exposure (90+ DPD)
          </div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-red-700">
            {formatCurrencyCompact(kpis.defaultExposure, currency)}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            {kpis.defaultRateByExposure}% of total active exposure
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <div className="text-xs font-semibold text-slate-500">
            Expected Credit Loss (ECL)
          </div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-[#0F172A]">
            {formatCurrencyCompact(kpis.totalExpectedLoss, currency)}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Formula: EAD × Logistic PD × LGD
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs">
          <div className="text-xs font-semibold text-slate-500">
            Logistic PD Model ROC-AUC
          </div>
          <div className="mt-1.5 text-2xl font-bold font-mono tabular-nums text-[#1D4ED8]">
            {mlSummary.evaluation.rocAuc}
          </div>
          <div className="mt-1 text-xs text-slate-500">
            Brier Score: {mlSummary.evaluation.brierScore} · Watchlist:{' '}
            {mlSummary.divergenceCount}
          </div>
        </div>
      </div>

      {/* Section 10: Structured Risk Analysis Table with Dimension Selector */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-4">
          <div>
            <h2 className="text-base font-bold text-[#0F172A]">
              1. Structured Credit Risk Analysis Table
            </h2>
            <p className="text-xs text-slate-500">
              Formula: Default Rate = Default Count / Loan Count × 100. Switch risk dimensions below.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'grade', label: 'By Loan Grade' },
                { id: 'purpose', label: 'By Loan Purpose' },
                { id: 'dti', label: 'By DTI Range' },
                { id: 'segment', label: 'By Segment' },
                { id: 'prior_default', label: 'By Prior Default' },
              ] as const
            ).map((dim) => (
              <button
                key={dim.id}
                onClick={() => setRiskDimension(dim.id)}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors cursor-pointer ${
                  riskDimension === dim.id
                    ? 'bg-[#0F172A] text-white'
                    : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                }`}
              >
                {dim.label}
              </button>
            ))}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 bg-slate-50">
                <th className="py-2.5 px-3 font-semibold">Segment / Cohort</th>
                <th className="py-2.5 px-3 font-semibold text-right">Loan Count</th>
                <th className="py-2.5 px-3 font-semibold text-right">Default Count</th>
                <th className="py-2.5 px-3 font-semibold text-right">Default Rate</th>
                <th className="py-2.5 px-3 font-semibold text-right">Average Loan Amount</th>
                <th className="py-2.5 px-3 font-semibold text-right">Total Exposure</th>
                <th className="py-2.5 px-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {structuredRiskRows.map((row) => (
                <tr key={row.segmentLabel} className="hover:bg-slate-50">
                  <td className="py-2.5 px-3 font-bold text-[#0F172A]">
                    {row.segmentLabel}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                    {row.loanCount}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-red-700 font-semibold">
                    {row.defaultCount}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                    <span
                      className={`px-2 py-0.5 rounded font-semibold ${
                        row.defaultRate >= 10
                          ? 'bg-red-50 text-red-700'
                          : row.defaultRate >= 4
                            ? 'bg-amber-50 text-amber-800'
                            : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      {row.defaultRate}%
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                    {formatCurrency(row.averageLoanAmount, currency)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                    {formatCurrencyCompact(row.totalExposure, currency)}
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    <button
                      onClick={() =>
                        onNavigateWithFilter('portfolio', row.filterPatch)
                      }
                      className="text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
                    >
                      Inspect →
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Dual Risk Architecture: Rule-Based Rubric vs. Trained 5-Factor Logistic Regression */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Left: Rule-Based Risk Categories */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#0F172A]">
              2A. Rule-Based Risk Categories (Deterministic Policy Rubric)
            </h2>
            <span className="px-2 py-0.5 text-[11px] font-mono bg-slate-100 text-slate-800 rounded font-semibold">
              0–100 Point Rubric
            </span>
          </div>
          <p className="text-xs text-slate-600">
            Explicitly labelled rule-based indicator computed from DPD (+45 max), Credit Score (+25 max), DTI (+15 max), Line Utilization (+10 max), and Collateral Coverage (+5 max).
          </p>

          <div className="space-y-2.5">
            {kpis.riskTierDistribution.map((t) => (
              <div
                key={t.tier}
                onClick={() =>
                  onNavigateWithFilter('portfolio', { riskTier: t.tier })
                }
                className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between text-xs cursor-pointer hover:border-[#1D4ED8]"
              >
                <span className="font-bold text-slate-900">{t.tier} Tier</span>
                <span className="font-mono text-slate-700">
                  <strong>{t.count}</strong> loans ·{' '}
                  {formatCurrencyCompact(t.outstandingBalance, currency)} (
                  {t.shareOfExposure}%)
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Right: Trained 5-Factor Logistic Regression PD Model */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-[#0F172A]">
              2B. Trained 5-Factor Logistic Credit Scoring Model (PD)
            </h2>
            <span className="px-2 py-0.5 text-[11px] font-mono bg-blue-50 text-[#1D4ED8] rounded font-semibold">
              ROC-AUC: {mlSummary.evaluation.rocAuc}
            </span>
          </div>
          <p className="text-xs text-slate-600">
            Statistical Probability of Default model trained on standardized Z-scores: P(Default) = 1 / (1 + exp(-z)).
          </p>

          <div className="space-y-2 text-xs">
            {mlSummary.evaluation.coefficients.map((c) => (
              <div
                key={c.feature}
                className="p-2.5 rounded bg-slate-50 border border-slate-200 flex items-center justify-between"
              >
                <div>
                  <div className="font-semibold text-slate-900">{c.feature}</div>
                  <div className="text-[11px] text-slate-500">
                    {c.interpretation}
                  </div>
                </div>
                <span className="font-mono font-bold text-[#1D4ED8]">
                  +{c.weight}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Early-Warning Divergence Watchlist */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-bold text-[#0F172A]">
              3. Early-Warning Watchlist ({mlSummary.divergenceCount} Accounts Requiring Attention)
            </h2>
            <p className="text-xs text-slate-500">
              Facilities currently in Low/Moderate Rule-Based tiers (&lt;30 DPD) where the Logistic PD model flags Elevated/Critical default probability due to high DTI and credit utilization.
            </p>
          </div>
          <button
            onClick={() =>
              onNavigateWithFilter('portfolio', { onlyModelDivergence: true })
            }
            className="text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
          >
            View All {mlSummary.divergenceCount} Watchlist Loans →
          </button>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 bg-slate-50">
                <th className="py-2.5 px-3 font-semibold">Loan ID</th>
                <th className="py-2.5 px-3 font-semibold">Borrower Token</th>
                <th className="py-2.5 px-3 font-semibold">Grade / Purpose</th>
                <th className="py-2.5 px-3 font-semibold text-right">Exposure</th>
                <th className="py-2.5 px-3 font-semibold text-right">Rule Tier</th>
                <th className="py-2.5 px-3 font-semibold text-right">Logistic PD</th>
                <th className="py-2.5 px-3 font-semibold text-right">DTI / Util</th>
                <th className="py-2.5 px-3 font-semibold text-right">Inspect</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {mlSummary.divergenceRecords.slice(0, 10).map((loan) => (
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
                    {loan.loan_type}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-semibold">
                    {formatCurrency(loan.outstanding_balance, currency)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-emerald-700">
                    {loan.rule_risk_tier} ({loan.rule_risk_score})
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono font-bold text-red-700">
                    {(loan.ml_default_probability * 100).toFixed(1)}% (
                    {loan.ml_risk_tier})
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono text-slate-600">
                    {loan.debt_to_income}% / {loan.payment_utilization_ratio}%
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    <button className="text-xs font-semibold text-[#1D4ED8] hover:underline">
                      Open
                    </button>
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
