/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  Users,
  ArrowUpRight,
  Info,
  ShieldAlert,
} from 'lucide-react';
import {
  ActiveModuleId,
  CustomerSegmentName,
  LoanRecord,
  PortfolioFilterState,
  SegmentMetricSummary,
} from '../types/credit';
import {
  CurrencyCode,
  formatCurrency,
  formatCurrencyCompact,
} from '../utils/formatters';

interface CustomerSegmentationViewProps {
  segments: SegmentMetricSummary[];
  records?: LoanRecord[];
  currency?: CurrencyCode;
  onNavigateWithFilter: (
    module: ActiveModuleId,
    filterPatch?: Partial<PortfolioFilterState>
  ) => void;
}

export const CustomerSegmentationView: React.FC<
  CustomerSegmentationViewProps
> = ({ segments, records = [], currency = 'INR', onNavigateWithFilter }) => {
  const [selectedSegment, setSelectedSegment] = useState<CustomerSegmentName>(
    'High-Risk Subprime'
  );

  const maxExposure = Math.max(
    ...segments.map((s) => s.outstandingBalance),
    1
  );

  // Additional borrower dimension breakdown: Previous Default & Home Ownership
  const dimensionBreakdown = useMemo(() => {
    const priorDef = records.filter((r) => r.previous_default);
    const noPriorDef = records.filter((r) => !r.previous_default);
    const calcRow = (label: string, sub: LoanRecord[]) => {
      const n = sub.length;
      const def = sub.filter((r) => r.default_indicator === 1).length;
      const exp = sub.reduce((s, r) => s + r.outstanding_balance, 0);
      const prin = sub.reduce((s, r) => s + r.principal_amount, 0);
      const dti =
        n > 0
          ? Number(
              (sub.reduce((s, r) => s + r.debt_to_income, 0) / n).toFixed(1)
            )
          : 0;
      return {
        label,
        count: n,
        exposure: exp,
        avgLoan: n > 0 ? Math.round(prin / n) : 0,
        defaultRate: n > 0 ? Number(((def / n) * 100).toFixed(2)) : 0,
        avgDTI: dti,
      };
    };

    return [
      calcRow('Prior Bureau Default = True', priorDef),
      calcRow('Prior Bureau Default = False (Clean History)', noPriorDef),
      calcRow(
        'Home Ownership: MORTGAGE',
        records.filter((r) => r.home_ownership === 'MORTGAGE')
      ),
      calcRow(
        'Home Ownership: OWN',
        records.filter((r) => r.home_ownership === 'OWN')
      ),
      calcRow(
        'Home Ownership: RENT',
        records.filter((r) => r.home_ownership === 'RENT')
      ),
    ];
  }, [records]);

  return (
    <div className="space-y-6">
      {/* Page 4 Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#1D4ED8] mb-1">
              LENDING ANALYTICS · PAGE 4 BORROWER SEGMENTATION WORKSPACE
            </div>
            <h1 className="text-2xl font-bold text-[#0F172A] tracking-tight">
              Rule-Based Borrower Segmentation & Cohort Intelligence
            </h1>
            <p className="text-sm text-slate-600 mt-0.5">
              Segments borrowers using transparent, deterministic credit rules across Credit Score, DTI, Loan Purpose, Employment Length, and Prior Default history.
            </p>
          </div>

          <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg max-w-md text-xs text-slate-600 flex items-start gap-2">
            <Info className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" />
            <div>
              <span className="font-semibold text-slate-900">
                Methodological Transparency:
              </span>{' '}
              Segments are assigned via mutually exclusive, deterministic credit policy rules (documented below), not an unvalidated black-box clustering model.
            </div>
          </div>
        </div>
      </div>

      {/* Segment Cards Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-5 gap-4">
        {segments.map((seg) => {
          const isSelected = selectedSegment === seg.segment;
          return (
            <div
              key={seg.segment}
              onClick={() => setSelectedSegment(seg.segment)}
              className={`bg-white rounded-xl p-4 border transition-all cursor-pointer ${
                isSelected
                  ? 'border-[#1D4ED8] ring-2 ring-[#1D4ED8]/15'
                  : 'border-slate-200 hover:border-slate-300'
              }`}
            >
              <div className="flex items-center justify-between text-xs font-bold text-[#0F172A]">
                <span>{seg.segment}</span>
                <span className="font-mono text-slate-500">
                  {seg.loanCount}
                </span>
              </div>
              <div className="mt-2 text-lg font-bold font-mono tabular-nums text-[#1D4ED8]">
                {formatCurrencyCompact(seg.outstandingBalance, currency)}
              </div>
              <div className="text-[11px] text-slate-500 mt-0.5">
                {seg.shareOfPortfolio}% of portfolio exposure
              </div>
              <div className="mt-3 pt-2.5 border-t border-slate-100 space-y-1 text-[11px] font-mono">
                <div className="flex justify-between">
                  <span className="font-sans text-slate-500">Default Rate:</span>
                  <span
                    className={
                      seg.defaultRate >= 10
                        ? 'text-red-700 font-bold'
                        : 'text-slate-800 font-semibold'
                    }
                  >
                    {seg.defaultRate}%
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="font-sans text-slate-500">Avg DTI:</span>
                  <span className="text-slate-900 font-semibold">
                    {seg.avgDTI}%
                  </span>
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Complete Segmentation Rule & Performance Table */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-base font-bold text-[#0F172A]">
              1. Documented Segmentation Rules & Cohort Performance Matrix
            </h2>
            <p className="text-xs text-slate-500">
              Click any segment row to open its underlying borrower records in Data Explorer.
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 bg-slate-50">
                <th className="py-2.5 px-3 font-semibold">Borrower Segment</th>
                <th className="py-2.5 px-3 font-semibold">Explicit Classification Rule</th>
                <th className="py-2.5 px-3 font-semibold text-right">Borrowers</th>
                <th className="py-2.5 px-3 font-semibold text-right">Loan Exposure</th>
                <th className="py-2.5 px-3 font-semibold text-right">Avg Loan</th>
                <th className="py-2.5 px-3 font-semibold text-right">Default Rate</th>
                <th className="py-2.5 px-3 font-semibold text-right">30+ DPD Rate</th>
                <th className="py-2.5 px-3 font-semibold text-right">Avg DTI</th>
                <th className="py-2.5 px-3 font-semibold text-right">Drill Down</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {segments.map((seg) => (
                <tr
                  key={seg.segment}
                  onClick={() =>
                    onNavigateWithFilter('portfolio', {
                      customerSegment: seg.segment,
                    })
                  }
                  className="hover:bg-slate-50 cursor-pointer"
                >
                  <td className="py-3 px-3 font-bold text-[#0F172A]">
                    {seg.segment}
                  </td>
                  <td className="py-3 px-3 font-mono text-[11px] text-slate-600">
                    {seg.ruleDefinition}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums">
                    {seg.loanCount}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums font-semibold text-slate-900">
                    {formatCurrencyCompact(seg.outstandingBalance, currency)} (
                    {seg.shareOfPortfolio}%)
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700">
                    {formatCurrencyCompact(seg.avgLoanAmount, currency)}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-red-700 font-semibold">
                    {seg.defaultRate}% ({seg.defaultCount})
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-amber-700 font-semibold">
                    {seg.delinquencyRate}%
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-800">
                    {seg.avgDTI}%
                  </td>
                  <td className="py-3 px-3 text-right">
                    <span className="text-[#1D4ED8] font-semibold hover:underline">
                      Inspect →
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Secondary Borrower Characteristics: Prior Default & Home Ownership */}
      {records.length > 0 && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
          <h2 className="text-base font-bold text-[#0F172A] mb-1">
            2. Secondary Borrower Characteristics (Prior Default & Home Ownership)
          </h2>
          <p className="text-xs text-slate-500 mb-4">
            Compares default rate, average loan size, and DTI across historical default status and home ownership tenure.
          </p>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 text-slate-500 bg-slate-50">
                  <th className="py-2.5 px-3 font-semibold">Borrower Characteristic</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Borrower Count</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Total Exposure</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Avg Loan Amount</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Default Rate</th>
                  <th className="py-2.5 px-3 font-semibold text-right">Average DTI</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {dimensionBreakdown.map((row) => (
                  <tr key={row.label} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3 font-semibold text-slate-900">
                      {row.label}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono">
                      {row.count}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono font-semibold">
                      {formatCurrencyCompact(row.exposure, currency)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono text-slate-700">
                      {formatCurrency(row.avgLoan, currency)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono font-semibold text-red-700">
                      {row.defaultRate}%
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono">
                      {row.avgDTI}%
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
