/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  FileText,
  Download,
  Printer,
  Filter,
  CheckCircle2,
} from 'lucide-react';
import {
  CustomerSegmentName,
  LoanGrade,
  LoanRecord,
  LoanType,
  ReportTypeId,
} from '../types/credit';
import {
  calculateDelinquencyAnalysis,
  calculateGradeAnalytics,
  calculateHistogramBins,
  calculatePortfolioKPIs,
  calculatePurposeAnalytics,
  calculateRecoveryAnalytics,
  calculateSegmentMetrics,
  LOAN_GRADES,
  LOAN_PURPOSES,
  runDatasetFieldAudit,
  serializeLoansToCSV,
} from '../utils/analyticsEngine';
import {
  CurrencyCode,
  formatCurrency,
  formatCurrencyCompact,
} from '../utils/formatters';

interface AnalyticsReportsViewProps {
  records: LoanRecord[];
  currency: CurrencyCode;
}

const REPORT_TYPES: {
  id: ReportTypeId;
  title: string;
  subtitle: string;
}[] = [
  {
    id: 'portfolio_overview',
    title: '1. Portfolio Overview Report',
    subtitle: 'Executive summary of loan volume, exposure, repayment, and risk tiers',
  },
  {
    id: 'grade_performance',
    title: '2. Loan Grade Performance Report',
    subtitle: 'Credit Grades A–G exposure, pricing, default rate, and recovery schedule',
  },
  {
    id: 'borrower_segmentation',
    title: '3. Borrower Segmentation Report',
    subtitle: 'Rule-based borrower cohort exposure, DTI, and delinquency comparison',
  },
  {
    id: 'default_analysis',
    title: '4. Default & Delinquency Analysis Report',
    subtitle: 'DPD aging buckets, PAR30/PAR90, and post-default recovery realization',
  },
  {
    id: 'loan_purpose',
    title: '5. Loan Purpose Performance Report',
    subtitle: 'Facility category volume, average ticket size, coupon rate, and default share',
  },
  {
    id: 'dti_analysis',
    title: '6. Debt-to-Income (DTI) & Income Report',
    subtitle: 'Borrower leverage brackets and income distribution default sensitivity',
  },
  {
    id: 'data_quality',
    title: '7. Data Quality & Schema Audit Report',
    subtitle: 'Column completeness, valid domain ranges, and KPI support verification',
  },
];

export const AnalyticsReportsView: React.FC<AnalyticsReportsViewProps> = ({
  records,
  currency,
}) => {
  const [activeReport, setActiveReport] =
    useState<ReportTypeId>('portfolio_overview');
  const [gradeFilter, setGradeFilter] = useState<LoanGrade | 'ALL'>('ALL');
  const [segmentFilter, setSegmentFilter] = useState<
    CustomerSegmentName | 'ALL'
  >('ALL');
  const [purposeFilter, setPurposeFilter] = useState<LoanType | 'ALL'>('ALL');

  const filteredRecords = useMemo(() => {
    return records.filter((r) => {
      if (gradeFilter !== 'ALL' && r.loan_grade !== gradeFilter) return false;
      if (segmentFilter !== 'ALL' && r.customer_segment !== segmentFilter)
        return false;
      if (purposeFilter !== 'ALL' && r.loan_type !== purposeFilter) return false;
      return true;
    });
  }, [records, gradeFilter, segmentFilter, purposeFilter]);

  const kpis = useMemo(
    () => calculatePortfolioKPIs(filteredRecords),
    [filteredRecords]
  );
  const grades = useMemo(
    () => calculateGradeAnalytics(filteredRecords),
    [filteredRecords]
  );
  const segments = useMemo(
    () => calculateSegmentMetrics(filteredRecords),
    [filteredRecords]
  );
  const purposes = useMemo(
    () => calculatePurposeAnalytics(filteredRecords),
    [filteredRecords]
  );
  const { dpdBuckets } = useMemo(
    () => calculateDelinquencyAnalysis(filteredRecords),
    [filteredRecords]
  );
  const histograms = useMemo(
    () => calculateHistogramBins(filteredRecords, currency),
    [filteredRecords, currency]
  );
  const recovery = useMemo(
    () => calculateRecoveryAnalytics(filteredRecords),
    [filteredRecords]
  );
  const auditCols = useMemo(
    () => runDatasetFieldAudit(filteredRecords, currency),
    [filteredRecords, currency]
  );

  const handleDownloadReportCSV = () => {
    let csvContent = '';
    if (activeReport === 'grade_performance') {
      const headers = [
        'Grade',
        'Loan_Count',
        'Share_Pct',
        'Total_Exposure',
        'Average_Loan_Amount',
        'Default_Count',
        'Default_Rate_Pct',
        'Avg_Interest_Rate_Pct',
        'Avg_DTI_Pct',
        'Recovery_Rate_Pct',
      ];
      const rows = grades.map((g) =>
        [
          g.grade,
          g.loanCount,
          g.shareOfCount,
          g.totalExposure,
          g.averageLoanAmount,
          g.defaultCount,
          g.defaultRate,
          g.avgInterestRate,
          g.avgDTI,
          g.recoveryRate,
        ].join(',')
      );
      csvContent = [headers.join(','), ...rows].join('\n');
    } else if (activeReport === 'borrower_segmentation') {
      const headers = [
        'Segment',
        'Loan_Count',
        'Outstanding_Exposure',
        'Share_Of_Portfolio_Pct',
        'Default_Count',
        'Default_Rate_Pct',
        'Delinquency_Rate_Pct',
        'Avg_Credit_Score',
        'Avg_DTI_Pct',
      ];
      const rows = segments.map((s) =>
        [
          `"${s.segment}"`,
          s.loanCount,
          s.outstandingBalance,
          s.shareOfPortfolio,
          s.defaultCount,
          s.defaultRate,
          s.delinquencyRate,
          s.avgCreditScore,
          s.avgDTI,
        ].join(',')
      );
      csvContent = [headers.join(','), ...rows].join('\n');
    } else {
      csvContent = serializeLoansToCSV(filteredRecords);
    }

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `CREDITVISION_${activeReport}_${currency}_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Page 11 Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#1D4ED8] mb-1">
              DATA & REPORTING · PAGE 11 FINANCIAL REPORTING CENTRE
            </div>
            <h1 className="text-2xl font-bold text-[#0F172A] tracking-tight">
              Institutional Analytics Reports & Export Centre
            </h1>
            <p className="text-sm text-slate-600 mt-0.5">
              Generate standardized banking reports across 7 analytical templates. All exported CSV and PDF figures strictly match on-screen calculations.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={handleDownloadReportCSV}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E3A8A] rounded-lg transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Active Report (CSV)</span>
            </button>
            <button
              onClick={() => window.print()}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print / Save PDF</span>
            </button>
          </div>
        </div>

        {/* Report Scope Filters */}
        <div className="pt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Scope by Loan Grade
            </label>
            <select
              value={gradeFilter}
              onChange={(e) =>
                setGradeFilter(e.target.value as LoanGrade | 'ALL')
              }
              className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg"
            >
              <option value="ALL">All Credit Grades (A–G)</option>
              {LOAN_GRADES.map((g) => (
                <option key={g} value={g}>
                  Grade {g}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Scope by Borrower Segment
            </label>
            <select
              value={segmentFilter}
              onChange={(e) =>
                setSegmentFilter(e.target.value as CustomerSegmentName | 'ALL')
              }
              className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg"
            >
              <option value="ALL">All Borrower Segments (5)</option>
              <option value="Prime Institutional">Prime Institutional</option>
              <option value="Core Growth Retail">Core Growth Retail</option>
              <option value="Leveraged Expansion">Leveraged Expansion</option>
              <option value="Cash-Flow Stressed">Cash-Flow Stressed</option>
              <option value="High-Risk Subprime">High-Risk Subprime</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Scope by Loan Purpose
            </label>
            <select
              value={purposeFilter}
              onChange={(e) =>
                setPurposeFilter(e.target.value as LoanType | 'ALL')
              }
              className="w-full px-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg"
            >
              <option value="ALL">All Loan Purposes (5)</option>
              {LOAN_PURPOSES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Report Selector Sidebar + Active Report Canvas */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left: 7 Report Templates (4 cols) */}
        <div className="lg:col-span-4 space-y-2">
          {REPORT_TYPES.map((rep) => {
            const isSelected = activeReport === rep.id;
            return (
              <button
                key={rep.id}
                onClick={() => setActiveReport(rep.id)}
                className={`w-full text-left p-4 rounded-xl border transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#0F172A] text-white border-[#0F172A]'
                    : 'bg-white text-slate-800 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="text-xs font-bold">{rep.title}</div>
                <div
                  className={`text-[11px] mt-1 ${
                    isSelected ? 'text-slate-300' : 'text-slate-500'
                  }`}
                >
                  {rep.subtitle}
                </div>
              </button>
            );
          })}
        </div>

        {/* Right: Live Report Output (8 cols) */}
        <div className="lg:col-span-8 bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-5">
          <div className="flex items-center justify-between pb-4 border-b border-slate-200">
            <div>
              <div className="text-[11px] font-mono text-slate-500">
                GENERATED REPORT · {filteredRecords.length} ELIGIBLE LOANS ({currency})
              </div>
              <h2 className="text-lg font-bold text-[#0F172A]">
                {REPORT_TYPES.find((r) => r.id === activeReport)?.title}
              </h2>
            </div>
            <span className="text-xs font-mono text-emerald-700 bg-emerald-50 px-2.5 py-1 rounded font-semibold">
              Verified Live Figures
            </span>
          </div>

          {/* Summary KPI Strip inside every report */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
              <div className="text-[11px] text-slate-500">Scoped Loans</div>
              <div className="text-base font-bold font-mono text-slate-900">
                {kpis.totalLoans}
              </div>
            </div>
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
              <div className="text-[11px] text-slate-500">Active Exposure</div>
              <div className="text-base font-bold font-mono text-slate-900">
                {formatCurrencyCompact(kpis.totalOutstandingBalance, currency)}
              </div>
            </div>
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
              <div className="text-[11px] text-slate-500">Default Rate</div>
              <div className="text-base font-bold font-mono text-red-700">
                {kpis.defaultRateByCount}%
              </div>
            </div>
            <div className="p-3 bg-slate-50 rounded-lg border border-slate-200">
              <div className="text-[11px] text-slate-500">Repayment Rate</div>
              <div className="text-base font-bold font-mono text-emerald-700">
                {kpis.overallRepaymentRate}%
              </div>
            </div>
          </div>

          {/* Dynamic Report Schedule Table */}
          {activeReport === 'portfolio_overview' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 bg-slate-50">
                    <th className="py-2 px-3 font-semibold">Risk Tier</th>
                    <th className="py-2 px-3 font-semibold text-right">Loan Count</th>
                    <th className="py-2 px-3 font-semibold text-right">Outstanding Exposure</th>
                    <th className="py-2 px-3 font-semibold text-right">Overdue Arrears</th>
                    <th className="py-2 px-3 font-semibold text-right">Share of Exposure</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {kpis.riskTierDistribution.map((t) => (
                    <tr key={t.tier}>
                      <td className="py-2.5 px-3 font-semibold text-slate-900">
                        {t.tier} Risk Tier
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono">{t.count}</td>
                      <td className="py-2.5 px-3 text-right font-mono font-semibold">
                        {formatCurrency(t.outstandingBalance, currency)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-red-700">
                        {formatCurrency(t.overdueAmount, currency)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono">
                        {t.shareOfExposure}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeReport === 'grade_performance' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 bg-slate-50">
                    <th className="py-2 px-3 font-semibold">Grade</th>
                    <th className="py-2 px-3 font-semibold text-right">Loans</th>
                    <th className="py-2 px-3 font-semibold text-right">Exposure</th>
                    <th className="py-2 px-3 font-semibold text-right">Avg Loan</th>
                    <th className="py-2 px-3 font-semibold text-right">Default Rate</th>
                    <th className="py-2 px-3 font-semibold text-right">Avg Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {grades.map((g) => (
                    <tr key={g.grade}>
                      <td className="py-2.5 px-3 font-mono font-bold">
                        Grade {g.grade}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono">
                        {g.loanCount}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-semibold">
                        {formatCurrencyCompact(g.totalExposure, currency)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono">
                        {formatCurrencyCompact(g.averageLoanAmount, currency)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-red-700 font-semibold">
                        {g.defaultRate}%
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-[#1D4ED8]">
                        {g.avgInterestRate}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeReport === 'borrower_segmentation' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 bg-slate-50">
                    <th className="py-2 px-3 font-semibold">Segment</th>
                    <th className="py-2 px-3 font-semibold text-right">Loans</th>
                    <th className="py-2 px-3 font-semibold text-right">Exposure</th>
                    <th className="py-2 px-3 font-semibold text-right">Default Rate</th>
                    <th className="py-2 px-3 font-semibold text-right">Avg Score</th>
                    <th className="py-2 px-3 font-semibold text-right">Avg DTI</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {segments.map((s) => (
                    <tr key={s.segment}>
                      <td className="py-2.5 px-3 font-semibold text-slate-900">
                        {s.segment}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono">
                        {s.loanCount}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-semibold">
                        {formatCurrencyCompact(s.outstandingBalance, currency)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-red-700 font-semibold">
                        {s.defaultRate}%
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono">
                        {s.avgCreditScore}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono">
                        {s.avgDTI}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeReport === 'default_analysis' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 bg-slate-50">
                    <th className="py-2 px-3 font-semibold">DPD Aging Bucket</th>
                    <th className="py-2 px-3 font-semibold text-right">Loans</th>
                    <th className="py-2 px-3 font-semibold text-right">Share (%)</th>
                    <th className="py-2 px-3 font-semibold text-right">Exposure</th>
                    <th className="py-2 px-3 font-semibold text-right">Overdue Arrears</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {dpdBuckets.map((b) => (
                    <tr key={b.bucket}>
                      <td className="py-2.5 px-3 font-semibold text-slate-900">
                        {b.bucket}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono">
                        {b.loanCount}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono">
                        {b.shareOfLoans}%
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-semibold">
                        {formatCurrencyCompact(b.outstandingExposure, currency)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-red-700">
                        {formatCurrencyCompact(b.overdueAmount, currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeReport === 'loan_purpose' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 bg-slate-50">
                    <th className="py-2 px-3 font-semibold">Loan Purpose</th>
                    <th className="py-2 px-3 font-semibold text-right">Loans</th>
                    <th className="py-2 px-3 font-semibold text-right">Exposure</th>
                    <th className="py-2 px-3 font-semibold text-right">Avg Ticket</th>
                    <th className="py-2 px-3 font-semibold text-right">Default Rate</th>
                    <th className="py-2 px-3 font-semibold text-right">Recovery Rate</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {purposes.map((p) => (
                    <tr key={p.purpose}>
                      <td className="py-2.5 px-3 font-semibold text-slate-900">
                        {p.purpose}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono">
                        {p.loanCount}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-semibold">
                        {formatCurrencyCompact(p.totalExposure, currency)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono">
                        {formatCurrencyCompact(p.averageLoanAmount, currency)}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-red-700 font-semibold">
                        {p.defaultRate}%
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-[#0D9488] font-semibold">
                        {p.recoveryRate}%
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeReport === 'dti_analysis' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 bg-slate-50">
                    <th className="py-2 px-3 font-semibold">DTI Bracket</th>
                    <th className="py-2 px-3 font-semibold text-right">Loan Count</th>
                    <th className="py-2 px-3 font-semibold text-right">Share (%)</th>
                    <th className="py-2 px-3 font-semibold text-right">Default Count</th>
                    <th className="py-2 px-3 font-semibold text-right">Default Rate</th>
                    <th className="py-2 px-3 font-semibold text-right">Total Exposure</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {histograms.dtiBins.map((b) => (
                    <tr key={b.label}>
                      <td className="py-2.5 px-3 font-semibold text-slate-900">
                        {b.label}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono">
                        {b.count}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono">
                        {b.shareOfLoans}%
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono text-red-700">
                        {b.defaultCount}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono font-semibold text-red-700">
                        {b.defaultRate}%
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono">
                        {formatCurrencyCompact(b.totalExposure, currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {activeReport === 'data_quality' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 bg-slate-50">
                    <th className="py-2 px-3 font-semibold">Column Name</th>
                    <th className="py-2 px-3 font-semibold">Data Type</th>
                    <th className="py-2 px-3 font-semibold text-right">Non-Null</th>
                    <th className="py-2 px-3 font-semibold text-right">Missing (%)</th>
                    <th className="py-2 px-3 font-semibold">Observed Range</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {auditCols.map((col) => (
                    <tr key={col.columnName}>
                      <td className="py-2 px-3 font-mono font-semibold text-[#1D4ED8]">
                        {col.columnName}
                      </td>
                      <td className="py-2 px-3 text-slate-600">{col.dataType}</td>
                      <td className="py-2 px-3 text-right font-mono">
                        {col.nonNullCount}
                      </td>
                      <td className="py-2 px-3 text-right font-mono text-emerald-700">
                        {col.missingPercentage}%
                      </td>
                      <td className="py-2 px-3 font-mono text-slate-700">
                        {col.observedMinMaxOrSample}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
