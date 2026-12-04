/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Sliders,
  Info,
  RotateCcw,
  Bot,
  AlertTriangle,
  CheckCircle2,
} from 'lucide-react';
import {
  ActiveModuleId,
  EmploymentLength,
  LoanGrade,
  LoanRecord,
  LoanType,
  PortfolioFilterState,
  PortfolioKPIs,
  SegmentMetricSummary,
  StressScenarioId,
} from '../types/credit';
import {
  calculateGradeAnalytics,
  calculateHistogramBins,
  calculatePortfolioKPIs,
  calculatePurposeAnalytics,
  LOAN_GRADES,
  LOAN_PURPOSES,
  simulateStressScenarioResult,
} from '../utils/analyticsEngine';
import {
  CurrencyCode,
  formatCurrency,
  formatCurrencyCompact,
} from '../utils/formatters';

interface ExecutiveDashboardViewProps {
  records: LoanRecord[];
  kpis: PortfolioKPIs;
  segments: SegmentMetricSummary[];
  currency: CurrencyCode;
  selectedRegion: string;
  onSelectRegion: (region: string) => void;
  onNavigateWithFilter: (
    module: ActiveModuleId,
    filterPatch?: Partial<PortfolioFilterState>
  ) => void;
  onOpenCopilot: () => void;
}

const EMPLOYMENT_OPTIONS: EmploymentLength[] = [
  '< 1 year',
  '1-3 years',
  '3-5 years',
  '5-10 years',
  '10+ years',
];

export const ExecutiveDashboardView: React.FC<ExecutiveDashboardViewProps> = ({
  records,
  currency,
  selectedRegion,
  onSelectRegion,
  onNavigateWithFilter,
  onOpenCopilot,
}) => {
  // Page-level interactive filters for Portfolio Overview (Section 6)
  const [gradeFilter, setGradeFilter] = useState<LoanGrade | 'ALL'>('ALL');
  const [purposeFilter, setPurposeFilter] = useState<LoanType | 'ALL'>('ALL');
  const [empFilter, setEmpFilter] = useState<EmploymentLength | 'ALL'>('ALL');
  const [defaultFilter, setDefaultFilter] = useState<
    'ALL' | 'DEFAULTED' | 'NON_DEFAULTED'
  >('ALL');
  const [stressScenario, setStressScenario] =
    useState<StressScenarioId>('baseline');

  const uniqueRegions = useMemo(
    () => Array.from(new Set(records.map((r) => r.region))),
    [records]
  );

  // Filter records dynamically based on Page 1 filters
  const scopedRecords = useMemo(() => {
    return records.filter((r) => {
      if (gradeFilter !== 'ALL' && r.loan_grade !== gradeFilter) return false;
      if (purposeFilter !== 'ALL' && r.loan_type !== purposeFilter) return false;
      if (empFilter !== 'ALL' && r.employment_length !== empFilter) return false;
      if (defaultFilter === 'DEFAULTED' && r.default_indicator !== 1)
        return false;
      if (defaultFilter === 'NON_DEFAULTED' && r.default_indicator !== 0)
        return false;
      return true;
    });
  }, [records, gradeFilter, purposeFilter, empFilter, defaultFilter]);

  const activeKpis = useMemo(
    () => calculatePortfolioKPIs(scopedRecords),
    [scopedRecords]
  );
  const gradeMetrics = useMemo(
    () => calculateGradeAnalytics(scopedRecords),
    [scopedRecords]
  );
  const purposeMetrics = useMemo(
    () => calculatePurposeAnalytics(scopedRecords),
    [scopedRecords]
  );
  const histograms = useMemo(
    () => calculateHistogramBins(scopedRecords, currency),
    [scopedRecords, currency]
  );
  const stressResult = useMemo(
    () => simulateStressScenarioResult(scopedRecords, stressScenario),
    [scopedRecords, stressScenario]
  );

  const hasLocalFilter =
    gradeFilter !== 'ALL' ||
    purposeFilter !== 'ALL' ||
    empFilter !== 'ALL' ||
    defaultFilter !== 'ALL' ||
    selectedRegion !== 'ALL';

  const handleResetOverviewFilters = () => {
    setGradeFilter('ALL');
    setPurposeFilter('ALL');
    setEmpFilter('ALL');
    setDefaultFilter('ALL');
    onSelectRegion('ALL');
  };

  const maxGradeCount = Math.max(...gradeMetrics.map((g) => g.loanCount), 1);
  const maxGradeDefault = Math.max(
    ...gradeMetrics.map((g) => g.defaultRate),
    1
  );
  const maxPurposeCount = Math.max(
    ...purposeMetrics.map((p) => p.loanCount),
    1
  );
  const maxIncomeBin = Math.max(
    ...histograms.annualIncomeBins.map((b) => b.count),
    1
  );
  const maxDtiBin = Math.max(...histograms.dtiBins.map((b) => b.count), 1);

  const worstGrade = [...gradeMetrics].sort(
    (a, b) => b.defaultRate - a.defaultRate
  )[0];
  const highestExposurePurpose = [...purposeMetrics].sort(
    (a, b) => b.totalExposure - a.totalExposure
  )[0];

  return (
    <div className="space-y-6">
      {/* Page 1 Header + Interactive Overview Filter Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#1D4ED8] mb-1">
              OVERVIEW · EXECUTIVE INTELLIGENCE WORKSPACE
            </div>
            <h1 className="text-2xl font-bold text-[#0F172A] tracking-tight">
              Credit Portfolio Overview
            </h1>
            <p className="text-sm text-slate-600 mt-0.5">
              Portfolio performance, borrower behaviour and credit-risk monitoring across{' '}
              <span className="font-mono font-semibold text-slate-900">
                {activeKpis.totalLoans}
              </span>{' '}
              active and historical facilities.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={onOpenCopilot}
              className="flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E3A8A] rounded-lg transition-colors cursor-pointer"
            >
              <Bot className="w-4 h-4" />
              <span>Ask AI Credit Assistant</span>
            </button>
            <button
              onClick={() => onNavigateWithFilter('reports')}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              <span>Generate Report</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {/* Interactive Overview Filters (Grade, Purpose, Employment Length, Default Status, Region) */}
        <div className="pt-4 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3 items-end">
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Loan Grade (A–G)
            </label>
            <select
              value={gradeFilter}
              onChange={(e) =>
                setGradeFilter(e.target.value as LoanGrade | 'ALL')
              }
              className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-[#1D4ED8]"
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
              Loan Purpose
            </label>
            <select
              value={purposeFilter}
              onChange={(e) =>
                setPurposeFilter(e.target.value as LoanType | 'ALL')
              }
              className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-[#1D4ED8]"
            >
              <option value="ALL">All Purposes (5)</option>
              {LOAN_PURPOSES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Employment Length
            </label>
            <select
              value={empFilter}
              onChange={(e) =>
                setEmpFilter(e.target.value as EmploymentLength | 'ALL')
              }
              className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-[#1D4ED8]"
            >
              <option value="ALL">All Tenures</option>
              {EMPLOYMENT_OPTIONS.map((emp) => (
                <option key={emp} value={emp}>
                  {emp}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Default Status
            </label>
            <select
              value={defaultFilter}
              onChange={(e) =>
                setDefaultFilter(
                  e.target.value as 'ALL' | 'DEFAULTED' | 'NON_DEFAULTED'
                )
              }
              className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-[#1D4ED8]"
            >
              <option value="ALL">All Loans</option>
              <option value="NON_DEFAULTED">Performing / Non-Defaulted</option>
              <option value="DEFAULTED">Defaulted (90+ DPD)</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Regional Banking Hub
            </label>
            <select
              value={selectedRegion}
              onChange={(e) => onSelectRegion(e.target.value)}
              className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg text-slate-900 focus:outline-none focus:border-[#1D4ED8]"
            >
              <option value="ALL">All Regions</option>
              {uniqueRegions.map((reg) => (
                <option key={reg} value={reg}>
                  {reg}
                </option>
              ))}
            </select>
          </div>

          <div className="flex items-center justify-end">
            <button
              onClick={handleResetOverviewFilters}
              disabled={!hasLocalFilter}
              className={`w-full flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                hasLocalFilter
                  ? 'bg-white border-slate-300 text-slate-800 hover:bg-slate-100 cursor-pointer'
                  : 'bg-slate-50 border-slate-200 text-slate-400 cursor-not-allowed'
              }`}
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset Filters</span>
            </button>
          </div>
        </div>
      </div>

      {/* Section 6: 8 Core KPI Cards with Definition Tooltips */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* KPI 1: Total Loans */}
        <div
          onClick={() => onNavigateWithFilter('portfolio')}
          className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs hover:border-[#1D4ED8] transition-colors cursor-pointer group"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span className="flex items-center gap-1.5">
              <span>1. Total Loans</span>
              <span title="Definition: COUNT(DISTINCT loan_id) across the filtered lending dataset.">
                <Info className="w-3.5 h-3.5 text-slate-400" />
              </span>
            </span>
            <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-[#1D4ED8]" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-[#0F172A]">
            {activeKpis.totalLoans.toLocaleString()}
          </div>
          <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
            <span>Active / Current:</span>
            <span className="font-mono font-semibold text-[#0D9488]">
              {activeKpis.activeLoans} facilities
            </span>
          </div>
        </div>

        {/* KPI 2: Total Loan Amount */}
        <div
          onClick={() => onNavigateWithFilter('loan_analytics')}
          className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs hover:border-[#1D4ED8] transition-colors cursor-pointer group"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span className="flex items-center gap-1.5">
              <span>2. Total Loan Amount</span>
              <span title="Definition: SUM(principal_amount) originated across all eligible loans.">
                <Info className="w-3.5 h-3.5 text-slate-400" />
              </span>
            </span>
            <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-[#1D4ED8]" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-[#0F172A]">
            {formatCurrencyCompact(activeKpis.totalPrincipalAmount, currency)}
          </div>
          <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
            <span>Active Exposure:</span>
            <span className="font-mono font-semibold text-slate-900">
              {formatCurrencyCompact(
                activeKpis.totalOutstandingBalance,
                currency
              )}
            </span>
          </div>
        </div>

        {/* KPI 3: Average Loan Amount */}
        <div
          onClick={() => onNavigateWithFilter('loan_analytics')}
          className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs hover:border-[#1D4ED8] transition-colors cursor-pointer group"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span className="flex items-center gap-1.5">
              <span>3. Average Loan Amount</span>
              <span title="Definition: Mean loan principal = SUM(principal_amount) / COUNT(loan_id).">
                <Info className="w-3.5 h-3.5 text-slate-400" />
              </span>
            </span>
            <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-[#1D4ED8]" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-[#0F172A]">
            {formatCurrencyCompact(activeKpis.averageLoanAmount, currency)}
          </div>
          <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
            <span>Exact Mean:</span>
            <span className="font-mono font-semibold text-slate-800">
              {formatCurrency(activeKpis.averageLoanAmount, currency)}
            </span>
          </div>
        </div>

        {/* KPI 4: Defaulted Loans & Default Rate */}
        <div
          onClick={() =>
            onNavigateWithFilter('portfolio', { defaultStatus: 'DEFAULTED' })
          }
          className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs hover:border-red-600 transition-colors cursor-pointer group"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span className="flex items-center gap-1.5">
              <span>4. Default Rate (90+ DPD)</span>
              <span title="Definition: Defaulted loans (default_indicator = 1) / Total eligible loans × 100.">
                <Info className="w-3.5 h-3.5 text-slate-400" />
              </span>
            </span>
            <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-red-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2.5">
            <span className="text-2xl font-bold font-mono tabular-nums text-red-700">
              {activeKpis.defaultRateByCount}%
            </span>
            <span className="text-xs font-mono text-slate-500">
              ({activeKpis.defaultedLoanCount} loans)
            </span>
          </div>
          <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
            <span>Default Exposure:</span>
            <span className="font-mono font-semibold text-red-700">
              {formatCurrencyCompact(activeKpis.defaultExposure, currency)}
            </span>
          </div>
        </div>

        {/* KPI 5: Weighted Average Interest Rate */}
        <div
          onClick={() => onNavigateWithFilter('grade_analysis')}
          className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs hover:border-[#1D4ED8] transition-colors cursor-pointer group"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span className="flex items-center gap-1.5">
              <span>5. Average Interest Rate</span>
              <span title="Definition: Principal-weighted average nominal annual interest rate (%).">
                <Info className="w-3.5 h-3.5 text-slate-400" />
              </span>
            </span>
            <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-[#1D4ED8]" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-[#1D4ED8]">
            {activeKpis.weightedAvgInterestRate}%
          </div>
          <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
            <span>Avg Credit Score:</span>
            <span className="font-mono font-semibold text-slate-900">
              {activeKpis.avgCreditScore}
            </span>
          </div>
        </div>

        {/* KPI 6: Average Debt-to-Income Ratio */}
        <div
          onClick={() => onNavigateWithFilter('segmentation')}
          className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs hover:border-[#1D4ED8] transition-colors cursor-pointer group"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span className="flex items-center gap-1.5">
              <span>6. Average DTI Ratio</span>
              <span title="Definition: Mean borrower Debt-to-Income (DTI / FOIR) ratio across the portfolio.">
                <Info className="w-3.5 h-3.5 text-slate-400" />
              </span>
            </span>
            <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-[#1D4ED8]" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-[#0F172A]">
            {activeKpis.avgDebtToIncome}%
          </div>
          <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
            <span>High DTI (&gt;40%) Share:</span>
            <span className="font-mono font-semibold text-amber-700">
              {activeKpis.totalLoans > 0
                ? (
                    (scopedRecords.filter((r) => r.debt_to_income > 40).length /
                      activeKpis.totalLoans) *
                    100
                  ).toFixed(1)
                : 0}
              %
            </span>
          </div>
        </div>

        {/* KPI 7: Delinquency & PAR30 */}
        <div
          onClick={() => onNavigateWithFilter('delinquency')}
          className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs hover:border-amber-600 transition-colors cursor-pointer group"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span className="flex items-center gap-1.5">
              <span>7. Delinquent (30+ DPD)</span>
              <span title="Definition: Loans with Days Past Due >= 30 and Portfolio-at-Risk (PAR30) ratio.">
                <Info className="w-3.5 h-3.5 text-slate-400" />
              </span>
            </span>
            <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-amber-600" />
          </div>
          <div className="mt-2 flex items-baseline gap-2.5">
            <span className="text-2xl font-bold font-mono tabular-nums text-amber-700">
              {activeKpis.delinquencyRateByCount}%
            </span>
            <span className="text-xs font-mono text-slate-500">
              ({activeKpis.delinquentAccountCount} accts)
            </span>
          </div>
          <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
            <span>PAR30 Exposure Ratio:</span>
            <span className="font-mono font-semibold text-amber-800">
              {activeKpis.par30Rate}%
            </span>
          </div>
        </div>

        {/* KPI 8: Cumulative Repayment & Recovery Rate */}
        <div
          onClick={() => onNavigateWithFilter('repayment')}
          className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs hover:border-[#0D9488] transition-colors cursor-pointer group"
        >
          <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
            <span className="flex items-center gap-1.5">
              <span>8. Repayment & Recovery</span>
              <span title="Definition: Cumulative Repayment Rate = Total Repaid / Total Scheduled. Recovery Rate = Post-Default Recovered / Eligible Exposure.">
                <Info className="w-3.5 h-3.5 text-slate-400" />
              </span>
            </span>
            <ArrowUpRight className="w-4 h-4 text-slate-400 group-hover:text-[#0D9488]" />
          </div>
          <div className="mt-2 text-2xl font-bold font-mono tabular-nums text-emerald-700">
            {activeKpis.overallRepaymentRate}%
          </div>
          <div className="mt-2 pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-600">
            <span>Post-Default Recovery:</span>
            <span className="font-mono font-semibold text-[#0D9488]">
              {activeKpis.overallRecoveryRate}%
            </span>
          </div>
        </div>
      </div>

      {/* Main Visualizations Row 1: (A) Portfolio Distribution by Grade & (B) Default Rate by Grade */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart A: Portfolio Distribution by Grade */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1">
              <h2 className="text-base font-bold text-[#0F172A]">
                A. Portfolio Distribution by Credit Grade (A–G)
              </h2>
              <span className="text-xs font-mono text-slate-500">
                Unit: Loan Count & Exposure
              </span>
            </div>
            <p className="text-xs text-slate-500 mb-5">
              Click any credit grade bar to drill down into underlying borrower facilities.
            </p>

            <div className="space-y-3">
              {gradeMetrics.map((g) => {
                const widthPct = Math.max(
                  4,
                  Math.round((g.loanCount / maxGradeCount) * 100)
                );
                return (
                  <div
                    key={g.grade}
                    onClick={() =>
                      onNavigateWithFilter('portfolio', { loanGrade: g.grade })
                    }
                    className="group cursor-pointer"
                  >
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-semibold text-slate-800 group-hover:text-[#1D4ED8] flex items-center gap-2">
                        <span className="inline-flex items-center justify-center w-6 h-5 rounded bg-slate-100 font-mono font-bold text-[#0F172A]">
                          {g.grade}
                        </span>
                        <span>
                          Grade {g.grade} ({g.avgInterestRate}% avg rate)
                        </span>
                      </span>
                      <span className="font-mono tabular-nums text-slate-600">
                        <strong className="text-slate-900">{g.loanCount}</strong>{' '}
                        loans ({g.shareOfCount}%) ·{' '}
                        {formatCurrencyCompact(g.totalExposure, currency)}
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#1D4ED8] group-hover:bg-[#0D9488] transition-all rounded-full"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Metric: COUNT(loan_id) grouped by loan_grade</span>
            <button
              onClick={() => onNavigateWithFilter('grade_analysis')}
              className="font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
            >
              Open Full Grade Analysis →
            </button>
          </div>
        </div>

        {/* Chart B: Default Rate by Grade */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1">
              <h2 className="text-base font-bold text-[#0F172A]">
                B. Default Rate & Delinquency by Loan Grade
              </h2>
              <span className="text-xs font-mono text-slate-500">
                Unit: % of Grade Cohort
              </span>
            </div>
            <p className="text-xs text-slate-500 mb-5">
              Compares 90+ DPD Default Rate (crimson) and 30+ DPD Delinquency Rate (amber) across Grades A–G.
            </p>

            <div className="space-y-3">
              {gradeMetrics.map((g) => {
                const defWidth = Math.min(
                  100,
                  Math.max(2, Math.round((g.defaultRate / Math.max(maxGradeDefault, 25)) * 100))
                );
                const delinqWidth = Math.min(
                  100,
                  Math.max(3, Math.round((g.delinquencyRate / 65) * 100))
                );
                return (
                  <div
                    key={g.grade}
                    onClick={() =>
                      onNavigateWithFilter('portfolio', {
                        loanGrade: g.grade,
                        defaultStatus: 'DEFAULTED',
                      })
                    }
                    className="group cursor-pointer"
                  >
                    <div className="flex items-center justify-between text-xs mb-1">
                      <span className="font-semibold text-slate-800 group-hover:text-red-700">
                        Grade {g.grade}{' '}
                        <span className="font-normal text-slate-500">
                          (Avg Score: {g.avgCreditScore})
                        </span>
                      </span>
                      <span className="font-mono tabular-nums text-xs">
                        <span className="text-red-700 font-semibold">
                          Default: {g.defaultRate}%
                        </span>{' '}
                        <span className="text-slate-400">|</span>{' '}
                        <span className="text-amber-700">
                          30+ DPD: {g.delinquencyRate}%
                        </span>
                      </span>
                    </div>
                    <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden relative">
                      <div
                        className="h-full bg-amber-400/70 rounded-full absolute left-0 top-0"
                        style={{ width: `${delinqWidth}%` }}
                      />
                      <div
                        className="h-full bg-red-600 rounded-full relative z-10"
                        style={{ width: `${defWidth}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="mt-5 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-red-600 inline-block" />
                <span>Default Rate (90+ DPD)</span>
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-xs bg-amber-400 inline-block" />
                <span>Delinquency Rate (30+ DPD)</span>
              </span>
            </div>
            <span className="font-mono">
              Portfolio Default: {activeKpis.defaultRateByCount}%
            </span>
          </div>
        </div>
      </div>

      {/* Main Visualizations Row 2: (C) Loan Purpose Distribution & (F) Portfolio Default Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Chart C: Loan Purpose Distribution (7 cols) */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
          <div className="flex items-center justify-between mb-1">
            <h2 className="text-base font-bold text-[#0F172A]">
              C. Loan Purpose Distribution & Risk Comparison
            </h2>
            <button
              onClick={() => onNavigateWithFilter('purpose_analysis')}
              className="text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
            >
              Purpose Workspace →
            </button>
          </div>
          <p className="text-xs text-slate-500 mb-4">
            Facility volume, active exposure, average ticket size, and default rate across lending categories.
          </p>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500">
                  <th className="py-2 font-semibold">Loan Purpose</th>
                  <th className="py-2 font-semibold text-right">Loans</th>
                  <th className="py-2 font-semibold text-right">Exposure</th>
                  <th className="py-2 font-semibold text-right">Avg Ticket</th>
                  <th className="py-2 font-semibold text-right">Default Rate</th>
                  <th className="py-2 font-semibold w-28 pl-3">Share</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {purposeMetrics.map((p) => {
                  const barW = Math.max(
                    6,
                    Math.round((p.loanCount / maxPurposeCount) * 100)
                  );
                  return (
                    <tr
                      key={p.purpose}
                      onClick={() =>
                        onNavigateWithFilter('portfolio', {
                          loanType: p.purpose,
                        })
                      }
                      className="hover:bg-slate-50 cursor-pointer"
                    >
                      <td className="py-2.5 font-semibold text-slate-900">
                        {p.purpose}
                      </td>
                      <td className="py-2.5 text-right font-mono tabular-nums text-slate-700">
                        {p.loanCount} ({p.shareOfCount}%)
                      </td>
                      <td className="py-2.5 text-right font-mono tabular-nums font-medium text-slate-900">
                        {formatCurrencyCompact(p.totalExposure, currency)}
                      </td>
                      <td className="py-2.5 text-right font-mono tabular-nums text-slate-600">
                        {formatCurrencyCompact(p.averageLoanAmount, currency)}
                      </td>
                      <td className="py-2.5 text-right font-mono tabular-nums">
                        <span
                          className={
                            p.defaultRate >= 8
                              ? 'text-red-700 font-semibold'
                              : p.defaultRate >= 4
                                ? 'text-amber-700 font-semibold'
                                : 'text-emerald-700 font-semibold'
                          }
                        >
                          {p.defaultRate}%
                        </span>
                      </td>
                      <td className="py-2.5 pl-3">
                        <div className="w-full h-2 bg-slate-100 rounded-full overflow-hidden">
                          <div
                            className="h-full bg-[#0D9488] rounded-full"
                            style={{ width: `${barW}%` }}
                          />
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>

        {/* Chart F: Portfolio Default Overview (5 cols) */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 shadow-xs flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-1">
              <h2 className="text-base font-bold text-[#0F172A]">
                F. Portfolio Default & Performing Split
              </h2>
              <span className="text-xs font-mono text-slate-500">
                Count & Exposure
              </span>
            </div>
            <p className="text-xs text-slate-500 mb-4">
              Reconciliation of Performing (0–29 DPD), Delinquent Watchlist (30–89 DPD), and Defaulted (90+ DPD) facilities.
            </p>

            {/* Stacked Visual Bar */}
            {(() => {
              const total = activeKpis.totalLoans || 1;
              const defaulted = activeKpis.defaultedLoanCount;
              const delinq30to89 = Math.max(
                0,
                activeKpis.delinquentAccountCount - defaulted
              );
              const performing = Math.max(
                0,
                total - activeKpis.delinquentAccountCount
              );

              const perfPct = Number(((performing / total) * 100).toFixed(1));
              const delPct = Number(((delinq30to89 / total) * 100).toFixed(1));
              const defPct = Number(((defaulted / total) * 100).toFixed(1));

              return (
                <div className="space-y-4">
                  <div className="w-full h-5 bg-slate-100 rounded-lg overflow-hidden flex">
                    <div
                      className="h-full bg-emerald-600"
                      style={{ width: `${perfPct}%` }}
                      title={`Performing: ${performing} (${perfPct}%)`}
                    />
                    <div
                      className="h-full bg-amber-500"
                      style={{ width: `${delPct}%` }}
                      title={`Delinquent 30-89 DPD: ${delinq30to89} (${delPct}%)`}
                    />
                    <div
                      className="h-full bg-red-600"
                      style={{ width: `${defPct}%` }}
                      title={`Defaulted 90+ DPD: ${defaulted} (${defPct}%)`}
                    />
                  </div>

                  <div className="space-y-2.5 text-xs">
                    <div
                      onClick={() =>
                        onNavigateWithFilter('portfolio', {
                          defaultStatus: 'NON_DEFAULTED',
                        })
                      }
                      className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 hover:bg-slate-100 cursor-pointer"
                    >
                      <span className="flex items-center gap-2 font-medium text-slate-800">
                        <span className="w-2.5 h-2.5 rounded-full bg-emerald-600" />
                        <span>Performing / Current (0–29 DPD)</span>
                      </span>
                      <span className="font-mono font-semibold text-slate-900">
                        {performing} loans ({perfPct}%)
                      </span>
                    </div>

                    <div
                      onClick={() =>
                        onNavigateWithFilter('portfolio', {
                          onlyDelinquent: true,
                          defaultStatus: 'NON_DEFAULTED',
                        })
                      }
                      className="flex items-center justify-between p-2.5 rounded-lg bg-slate-50 hover:bg-slate-100 cursor-pointer"
                    >
                      <span className="flex items-center gap-2 font-medium text-slate-800">
                        <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
                        <span>Delinquent Watchlist (30–89 DPD)</span>
                      </span>
                      <span className="font-mono font-semibold text-amber-800">
                        {delinq30to89} loans ({delPct}%)
                      </span>
                    </div>

                    <div
                      onClick={() =>
                        onNavigateWithFilter('portfolio', {
                          defaultStatus: 'DEFAULTED',
                        })
                      }
                      className="flex items-center justify-between p-2.5 rounded-lg bg-red-50/60 hover:bg-red-50 cursor-pointer"
                    >
                      <span className="flex items-center gap-2 font-medium text-red-900">
                        <span className="w-2.5 h-2.5 rounded-full bg-red-600" />
                        <span>Defaulted / Non-Accrual (90+ DPD)</span>
                      </span>
                      <span className="font-mono font-semibold text-red-700">
                        {defaulted} loans ({defPct}%)
                      </span>
                    </div>
                  </div>
                </div>
              );
            })()}
          </div>

          <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
            <span>Expected Credit Loss (ECL):</span>
            <span className="font-mono font-semibold text-slate-900">
              {formatCurrencyCompact(activeKpis.totalExpectedLoss, currency)}
            </span>
          </div>
        </div>
      </div>

      {/* Main Visualizations Row 3: (D) Borrower Income Distribution & (E) Debt-to-Income Distribution */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart D: Borrower Income Distribution */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
          <div className="flex items-center justify-between mb-1">
            <h2 className="text-base font-bold text-[#0F172A]">
              D. Borrower Annual Income Distribution
            </h2>
            <span className="text-xs font-mono text-slate-500">
              Histogram & Default Rate
            </span>
          </div>
          <p className="text-xs text-slate-500 mb-4">
            Distribution of borrower annual income cohorts alongside cohort default rate.
          </p>

          <div className="space-y-3">
            {histograms.annualIncomeBins.map((bin) => {
              const barW = Math.max(
                4,
                Math.round((bin.count / maxIncomeBin) * 100)
              );
              return (
                <div key={bin.label} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-800">
                      {bin.label}
                    </span>
                    <span className="font-mono tabular-nums text-slate-600">
                      <strong className="text-slate-900">{bin.count}</strong>{' '}
                      loans ({bin.shareOfLoans}%) · Default:{' '}
                      <span className="text-red-700 font-semibold">
                        {bin.defaultRate}%
                      </span>
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#1E3A8A] rounded-full"
                      style={{ width: `${barW}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Chart E: Debt-to-Income (DTI) Distribution */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
          <div className="flex items-center justify-between mb-1">
            <h2 className="text-base font-bold text-[#0F172A]">
              E. Debt-to-Income (DTI) Distribution
            </h2>
            <span className="text-xs font-mono text-slate-500">
              DTI Bracket vs. Default Rate
            </span>
          </div>
          <p className="text-xs text-slate-500 mb-4">
            Displays borrower leverage concentration and empirical default rate escalation above 40% DTI.
          </p>

          <div className="space-y-3">
            {histograms.dtiBins.map((bin) => {
              const barW = Math.max(
                4,
                Math.round((bin.count / maxDtiBin) * 100)
              );
              return (
                <div
                  key={bin.label}
                  onClick={() =>
                    onNavigateWithFilter('portfolio', {
                      minDTI: bin.min,
                      maxDTI: bin.max === Infinity ? 100 : bin.max,
                    })
                  }
                  className="space-y-1 cursor-pointer group"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-800 group-hover:text-[#1D4ED8]">
                      {bin.label}
                    </span>
                    <span className="font-mono tabular-nums text-slate-600">
                      <strong className="text-slate-900">{bin.count}</strong>{' '}
                      loans ({bin.shareOfLoans}%) · Default:{' '}
                      <span
                        className={
                          bin.defaultRate >= 10
                            ? 'text-red-700 font-semibold'
                            : 'text-slate-800 font-semibold'
                        }
                      >
                        {bin.defaultRate}%
                      </span>
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className={`h-full rounded-full ${
                        bin.min >= 40 ? 'bg-amber-600' : 'bg-[#0D9488]'
                      }`}
                      style={{ width: `${barW}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Visualization G: Key Risk Observations + Interactive Stress-Test Simulator */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* G. Key Risk Observations (6 cols) */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-[#0F172A]">
                G. Key Risk Observations (Dataset-Calculated)
              </h2>
              <p className="text-xs text-slate-500">
                Empirical credit-risk findings derived directly from the active filtered portfolio.
              </p>
            </div>
            <button
              onClick={() => onNavigateWithFilter('insights')}
              className="text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
            >
              AI Assistant →
            </button>
          </div>

          <div className="space-y-3 text-xs">
            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 flex items-start gap-3">
              <AlertTriangle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-slate-900">
                  Grade Risk Concentration: Grade {worstGrade?.grade}
                </div>
                <p className="text-slate-600 mt-0.5 leading-relaxed">
                  Grade {worstGrade?.grade} records the highest default rate at{' '}
                  <span className="font-mono font-semibold text-red-700">
                    {worstGrade?.defaultRate}%
                  </span>{' '}
                  ({worstGrade?.defaultCount} of {worstGrade?.loanCount} loans) with average pricing of{' '}
                  <span className="font-mono font-semibold">
                    {worstGrade?.avgInterestRate}%
                  </span>
                  .
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 flex items-start gap-3">
              <Info className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-slate-900">
                  Primary Lending Exposure: {highestExposurePurpose?.purpose}
                </div>
                <p className="text-slate-600 mt-0.5 leading-relaxed">
                  {highestExposurePurpose?.purpose} represents{' '}
                  <span className="font-mono font-semibold text-slate-900">
                    {highestExposurePurpose?.shareOfExposure}%
                  </span>{' '}
                  of active portfolio exposure (
                  {formatCurrencyCompact(
                    highestExposurePurpose?.totalExposure || 0,
                    currency
                  )}
                  ) with a{' '}
                  <span className="font-mono font-semibold">
                    {highestExposurePurpose?.defaultRate}%
                  </span>{' '}
                  default rate.
                </p>
              </div>
            </div>

            <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200 flex items-start gap-3">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
              <div>
                <div className="font-semibold text-slate-900">
                  Repayment & Post-Default Recovery Buffer
                </div>
                <p className="text-slate-600 mt-0.5 leading-relaxed">
                  Cumulative repayment stands at{' '}
                  <span className="font-mono font-semibold text-emerald-700">
                    {activeKpis.overallRepaymentRate}%
                  </span>
                  , while post-default recovery across {activeKpis.defaultedLoanCount} defaulted loans recovers{' '}
                  <span className="font-mono font-semibold text-[#0D9488]">
                    {activeKpis.overallRecoveryRate}%
                  </span>{' '}
                  (
                  {formatCurrencyCompact(
                    activeKpis.totalRecoveredAmount,
                    currency
                  )}
                  ) of eligible exposure.
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Interactive Macro Stress-Test Simulator (6 cols) */}
        <div className="lg:col-span-6 bg-white border border-slate-200 rounded-xl p-6 shadow-xs flex flex-col justify-between space-y-4">
          <div>
            <div className="flex items-center justify-between mb-1">
              <h2 className="text-base font-bold text-[#0F172A] flex items-center gap-2">
                <Sliders className="w-4 h-4 text-[#1D4ED8]" />
                <span>Macro Sensitivity & Stress-Test Simulator</span>
              </h2>
              <span className="text-xs font-mono text-slate-500">
                Live Scenario Engine
              </span>
            </div>
            <p className="text-xs text-slate-500 mb-3">
              Simulate interest-rate and working-capital shocks on active facilities.
            </p>

            <div className="grid grid-cols-2 gap-2 mb-4">
              {(
                [
                  { id: 'baseline', label: 'Baseline Trajectory' },
                  { id: 'rbi_repo_hike_125bps', label: '+125 bps Rate Shock' },
                  { id: 'msme_supply_chain_shock', label: 'SME Cash-Flow Shock' },
                  { id: 'severe_stagflation', label: 'Severe Stagflation' },
                ] as { id: StressScenarioId; label: string }[]
              ).map((sc) => (
                <button
                  key={sc.id}
                  onClick={() => setStressScenario(sc.id)}
                  className={`px-3 py-2 text-xs font-semibold rounded-lg border text-left transition-colors cursor-pointer ${
                    stressScenario === sc.id
                      ? 'bg-[#0F172A] text-white border-[#0F172A]'
                      : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                  }`}
                >
                  {sc.label}
                </button>
              ))}
            </div>

            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200 text-xs text-slate-600 mb-4">
              {stressResult.description}
            </div>

            <div className="grid grid-cols-3 gap-3">
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                <div className="text-[11px] text-slate-500">Projected PAR30</div>
                <div className="text-lg font-bold font-mono tabular-nums text-[#0F172A] mt-0.5">
                  {stressResult.projectedPar30Rate}%
                </div>
                <div className="text-[11px] font-mono text-amber-700">
                  +{stressResult.par30DeltaBps} bps delta
                </div>
              </div>

              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                <div className="text-[11px] text-slate-500">Projected ECL</div>
                <div className="text-lg font-bold font-mono tabular-nums text-red-700 mt-0.5">
                  {formatCurrencyCompact(
                    stressResult.projectedExpectedLoss,
                    currency
                  )}
                </div>
                <div className="text-[11px] font-mono text-slate-500">
                  +{formatCurrencyCompact(stressResult.expectedLossDelta, currency)}
                </div>
              </div>

              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200">
                <div className="text-[11px] text-slate-500">Capital Buffer</div>
                <div className="text-lg font-bold font-mono tabular-nums text-[#1D4ED8] mt-0.5">
                  {formatCurrencyCompact(
                    stressResult.additionalCapitalBufferRequired,
                    currency
                  )}
                </div>
                <div className="text-[11px] font-mono text-slate-500">
                  {stressResult.impactedCriticalLoans} critical loans
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
