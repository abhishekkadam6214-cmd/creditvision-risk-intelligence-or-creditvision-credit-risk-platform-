/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  Award,
  ArrowUpRight,
  Info,
  Layers,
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
  calculatePurposeAnalytics,
  LOAN_GRADES,
  LOAN_PURPOSES,
} from '../utils/analyticsEngine';
import {
  CurrencyCode,
  formatCurrency,
  formatCurrencyCompact,
} from '../utils/formatters';

interface LoanGradePurposeViewProps {
  mode: 'grade' | 'purpose';
  records: LoanRecord[];
  currency: CurrencyCode;
  onNavigateWithFilter: (
    module: ActiveModuleId,
    filterPatch?: Partial<PortfolioFilterState>
  ) => void;
}

export const LoanGradePurposeView: React.FC<LoanGradePurposeViewProps> = ({
  mode,
  records,
  currency,
  onNavigateWithFilter,
}) => {
  const [selectedGrade, setSelectedGrade] = useState<LoanGrade>('A');
  const [selectedPurpose, setSelectedPurpose] = useState<LoanType>(
    'SME Working Capital'
  );

  const grades = useMemo(() => calculateGradeAnalytics(records), [records]);
  const purposes = useMemo(() => calculatePurposeAnalytics(records), [records]);

  // Cross-tabulation matrix: Grade (rows) x Purpose (columns)
  const gradePurposeMatrix = useMemo(() => {
    return LOAN_GRADES.map((g) => {
      const rowLoans = records.filter((r) => r.loan_grade === g);
      const byPurpose = LOAN_PURPOSES.map((p) => {
        const cellLoans = rowLoans.filter((r) => r.loan_type === p);
        const defCount = cellLoans.filter((r) => r.default_indicator === 1).length;
        return {
          purpose: p,
          count: cellLoans.length,
          exposure: cellLoans.reduce((s, r) => s + r.outstanding_balance, 0),
          defaultRate:
            cellLoans.length > 0
              ? Number(((defCount / cellLoans.length) * 100).toFixed(1))
              : 0,
        };
      });
      return { grade: g, total: rowLoans.length, byPurpose };
    });
  }, [records]);

  const maxExposure = Math.max(...grades.map((g) => g.totalExposure), 1);
  const maxDefaultRate = Math.max(...grades.map((g) => g.defaultRate), 1);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#1D4ED8] mb-1">
              {mode === 'grade'
                ? 'LENDING ANALYTICS · PAGE 3 LOAN GRADE PERFORMANCE'
                : 'LENDING ANALYTICS · LOAN PURPOSE INTELLIGENCE'}
            </div>
            <h1 className="text-2xl font-bold text-[#0F172A] tracking-tight">
              {mode === 'grade'
                ? 'Loan Grade Performance & Pricing Analysis (Grades A–G)'
                : 'Loan Purpose Exposure & Risk Performance'}
            </h1>
            <p className="text-sm text-slate-600 mt-0.5">
              {mode === 'grade'
                ? 'Evaluates loan count, exposure, average ticket size, default rate, interest rate pricing, and purpose mix across institutional grades A through G.'
                : 'Evaluates lending purpose concentration, ticket sizes, pricing spreads, and default outcomes across all 5 facility types.'}
            </p>
          </div>

          {/* Methodological Transparency Note required by Section 8 */}
          <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg max-w-md text-xs text-slate-600 flex items-start gap-2">
            <Info className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-slate-900">
                Grade Assignment Disclosure:
              </span>{' '}
              Grades A–G represent origination underwriting brackets derived from bureau credit score, DTI, and facility coupon rate, not a proprietary neural credit model.
            </div>
          </div>
        </div>
      </div>

      {/* Visual Comparison Row: Default Rate vs Grade & Exposure + Pricing vs Grade */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Chart 1: Loan Exposure & Average Interest Rate by Grade */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
          <div className="flex items-center justify-between mb-1">
            <h2 className="text-base font-bold text-[#0F172A]">
              1. Loan Exposure & Interest Rate Pricing by Grade
            </h2>
            <span className="text-xs font-mono text-slate-500">
              Exposure & APR (%)
            </span>
          </div>
          <p className="text-xs text-slate-500 mb-4">
            Illustrates risk-based pricing progression (interest rate rises from Grade A to Grade G) alongside active exposure.
          </p>

          <div className="space-y-3">
            {grades.map((g) => {
              const expW = Math.max(
                4,
                Math.round((g.totalExposure / maxExposure) * 100)
              );
              return (
                <div
                  key={g.grade}
                  onClick={() =>
                    onNavigateWithFilter('portfolio', { loanGrade: g.grade })
                  }
                  className="space-y-1 cursor-pointer group"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-900 group-hover:text-[#1D4ED8]">
                      Grade {g.grade} ({g.loanCount} loans · Avg Score {g.avgCreditScore})
                    </span>
                    <span className="font-mono tabular-nums text-slate-700">
                      <strong className="text-[#1D4ED8]">
                        {g.avgInterestRate}% APR
                      </strong>{' '}
                      · {formatCurrencyCompact(g.totalExposure, currency)} (
                      {g.shareOfExposure}%)
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#1D4ED8] group-hover:bg-[#0D9488] rounded-full"
                      style={{ width: `${expW}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Chart 2: Default Rate & Recovery Rate by Grade */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
          <div className="flex items-center justify-between mb-1">
            <h2 className="text-base font-bold text-[#0F172A]">
              2. Default Rate vs. Post-Default Recovery by Grade
            </h2>
            <span className="text-xs font-mono text-slate-500">
              DefaultCount / LoanCount
            </span>
          </div>
          <p className="text-xs text-slate-500 mb-4">
            Formula: Default Rate = Defaulted Loans (90+ DPD) / Total Grade Loans × 100.
          </p>

          <div className="space-y-3">
            {grades.map((g) => {
              const defW = Math.max(
                3,
                Math.round((g.defaultRate / Math.max(maxDefaultRate, 20)) * 100)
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
                  className="space-y-1 cursor-pointer group"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-900 group-hover:text-red-700">
                      Grade {g.grade} ({g.defaultCount} defaulted / {g.loanCount} total)
                    </span>
                    <span className="font-mono tabular-nums">
                      <span className="text-red-700 font-semibold">
                        Default: {g.defaultRate}%
                      </span>{' '}
                      ·{' '}
                      <span className="text-[#0D9488] font-semibold">
                        Recovery: {g.recoveryRate}%
                      </span>
                    </span>
                  </div>
                  <div className="w-full h-2.5 bg-slate-100 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-red-600 rounded-full"
                      style={{ width: `${defW}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Complete Grade Performance Ledger Table */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-bold text-[#0F172A]">
              3. Credit Grade Performance Schedule (Grades A–G)
            </h2>
            <p className="text-xs text-slate-500">
              Complete analytical table with loan counts, total exposure, average loan amount, default rate, pricing, and DTI.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 bg-slate-50/70">
                <th className="py-2.5 px-3 font-semibold">Grade</th>
                <th className="py-2.5 px-3 font-semibold text-right">Loan Count</th>
                <th className="py-2.5 px-3 font-semibold text-right">Total Exposure</th>
                <th className="py-2.5 px-3 font-semibold text-right">Avg Loan Amount</th>
                <th className="py-2.5 px-3 font-semibold text-right">Default Count</th>
                <th className="py-2.5 px-3 font-semibold text-right">Default Rate</th>
                <th className="py-2.5 px-3 font-semibold text-right">30+ DPD Rate</th>
                <th className="py-2.5 px-3 font-semibold text-right">Avg Interest Rate</th>
                <th className="py-2.5 px-3 font-semibold text-right">Avg DTI</th>
                <th className="py-2.5 px-3 font-semibold text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {grades.map((g) => (
                <tr key={g.grade} className="hover:bg-slate-50">
                  <td className="py-2.5 px-3 font-mono font-bold text-[#0F172A]">
                    Grade {g.grade}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                    {g.loanCount} ({g.shareOfCount}%)
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                    {formatCurrencyCompact(g.totalExposure, currency)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                    {formatCurrency(g.averageLoanAmount, currency)}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-red-700 font-semibold">
                    {g.defaultCount}
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                    <span
                      className={`px-2 py-0.5 rounded font-semibold ${
                        g.defaultRate >= 12
                          ? 'bg-red-50 text-red-700'
                          : g.defaultRate >= 5
                            ? 'bg-amber-50 text-amber-800'
                            : 'bg-emerald-50 text-emerald-700'
                      }`}
                    >
                      {g.defaultRate}%
                    </span>
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-amber-700">
                    {g.delinquencyRate}%
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-[#1D4ED8] font-semibold">
                    {g.avgInterestRate}%
                  </td>
                  <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-700">
                    {g.avgDTI}%
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    <button
                      onClick={() =>
                        onNavigateWithFilter('portfolio', {
                          loanGrade: g.grade,
                        })
                      }
                      className="text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
                    >
                      Drill Down →
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Loan Grade x Loan Purpose Cross-Matrix */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
        <h2 className="text-base font-bold text-[#0F172A] mb-1">
          4. Loan Grade × Loan Purpose Cross-Tabulation (Count & Default Rate)
        </h2>
        <p className="text-xs text-slate-500 mb-4">
          Click any cell to inspect loans matching both the selected Grade and Loan Purpose.
        </p>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 bg-slate-50/70">
                <th className="py-2.5 px-3 font-semibold">Grade</th>
                {LOAN_PURPOSES.map((p) => (
                  <th key={p} className="py-2.5 px-3 font-semibold text-right">
                    {p}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {gradePurposeMatrix.map((row) => (
                <tr key={row.grade} className="hover:bg-slate-50">
                  <td className="py-2.5 px-3 font-mono font-bold text-[#0F172A]">
                    Grade {row.grade}
                  </td>
                  {row.byPurpose.map((cell) => (
                    <td
                      key={cell.purpose}
                      onClick={() =>
                        onNavigateWithFilter('portfolio', {
                          loanGrade: row.grade,
                          loanType: cell.purpose,
                        })
                      }
                      className="py-2.5 px-3 text-right font-mono tabular-nums cursor-pointer hover:bg-blue-50/60 transition-colors"
                    >
                      <div className="font-semibold text-slate-900">
                        {cell.count} loans
                      </div>
                      <div
                        className={`text-[11px] ${
                          cell.defaultRate >= 10
                            ? 'text-red-700 font-semibold'
                            : 'text-slate-500'
                        }`}
                      >
                        Def: {cell.defaultRate}%
                      </div>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
