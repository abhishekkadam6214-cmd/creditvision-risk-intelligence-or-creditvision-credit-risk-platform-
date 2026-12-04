/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  X,
  ArrowUpRight,
  ShieldAlert,
  CheckCircle2,
  Calendar,
} from 'lucide-react';
import { CustomerSegmentName, LoanRecord } from '../types/credit';
import {
  CurrencyCode,
  formatCurrency,
  getRBIAssetClassification,
} from '../utils/formatters';

interface LoanDetailDrawerProps {
  loan: LoanRecord | null;
  currency?: CurrencyCode;
  onClose: () => void;
  onFilterBySegment: (segment: CustomerSegmentName) => void;
}

export const LoanDetailDrawer: React.FC<LoanDetailDrawerProps> = ({
  loan,
  currency = 'INR',
  onClose,
  onFilterBySegment,
}) => {
  if (!loan) return null;

  const assetClass = getRBIAssetClassification(loan.days_past_due, currency);
  const repaymentPct =
    loan.total_scheduled_to_date > 0
      ? Number(
          (
            (loan.total_repaid_amount / loan.total_scheduled_to_date) *
            100
          ).toFixed(1)
        )
      : 100;

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/40 backdrop-blur-[1px]">
      <div className="w-full max-w-2xl bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col justify-between overflow-y-auto">
        <div className="p-6 space-y-6">
          {/* Header */}
          <div className="flex items-start justify-between gap-4 pb-4 border-b border-slate-200">
            <div>
              <div className="flex items-center gap-2 text-xs font-mono text-[#1D4ED8] font-bold">
                <span>{loan.loan_id}</span>
                <span>·</span>
                <span>{loan.anonymized_borrower_id}</span>
                <span>·</span>
                <span>Grade {loan.loan_grade}</span>
              </div>
              <h2 className="text-xl font-bold text-[#0F172A] mt-1">
                {loan.borrower_name}
              </h2>
              <p className="text-xs text-slate-500 mt-0.5">
                {loan.loan_type} · {loan.region} · Originated{' '}
                {loan.origination_date}
              </p>
            </div>
            <button
              onClick={onClose}
              className="p-2 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Core Financial Summary Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200">
              <div className="text-[11px] text-slate-500">Originated Principal</div>
              <div className="text-base font-bold font-mono text-slate-900 mt-0.5">
                {formatCurrency(loan.principal_amount, currency)}
              </div>
              <div className="text-[11px] font-mono text-[#1D4ED8]">
                {loan.interest_rate}% APR · {loan.tenure_months}m
              </div>
            </div>

            <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200">
              <div className="text-[11px] text-slate-500">Outstanding Exposure</div>
              <div className="text-base font-bold font-mono text-slate-900 mt-0.5">
                {formatCurrency(loan.outstanding_balance, currency)}
              </div>
              <div className="text-[11px] font-mono text-slate-500">
                Installment: {formatCurrency(loan.monthly_installment, currency)}
              </div>
            </div>

            <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200">
              <div className="text-[11px] text-slate-500">Overdue Arrears & DPD</div>
              <div className="text-base font-bold font-mono text-red-700 mt-0.5">
                {formatCurrency(loan.overdue_amount, currency)}
              </div>
              <div className="text-[11px] font-mono text-slate-700">
                {loan.days_past_due} DPD ({assetClass.code})
              </div>
            </div>

            <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200">
              <div className="text-[11px] text-slate-500">Credit Score & Grade</div>
              <div className="text-base font-bold font-mono text-slate-900 mt-0.5">
                {loan.credit_score} (Grade {loan.loan_grade})
              </div>
              <div className="text-[11px] text-slate-500">
                Prior Default: {loan.previous_default ? 'Yes' : 'No'}
              </div>
            </div>

            <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200">
              <div className="text-[11px] text-slate-500">DTI & Annual Income</div>
              <div className="text-base font-bold font-mono text-slate-900 mt-0.5">
                {loan.debt_to_income}% DTI
              </div>
              <div className="text-[11px] font-mono text-slate-500">
                Inc: {formatCurrency(loan.annual_income, currency)}
              </div>
            </div>

            <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200">
              <div className="text-[11px] text-slate-500">Dual Risk Scoring</div>
              <div className="text-base font-bold font-mono text-[#1D4ED8] mt-0.5">
                Rule: {loan.rule_risk_score}/100 ({loan.rule_risk_tier})
              </div>
              <div className="text-[11px] font-mono text-slate-600">
                Logistic PD: {(loan.ml_default_probability * 100).toFixed(1)}%
              </div>
            </div>
          </div>

          {/* Post-Default Recovery Box if Defaulted */}
          {loan.default_indicator === 1 && (
            <div className="p-4 bg-teal-50/70 border border-teal-200 rounded-xl space-y-1 text-xs">
              <div className="font-bold text-[#0F172A]">
                Post-Default Recovery Workout Status
              </div>
              <div className="font-mono text-slate-700">
                Eligible Exposure:{' '}
                <strong>
                  {formatCurrency(loan.eligible_recovery_balance, currency)}
                </strong>{' '}
                · Recovered:{' '}
                <strong className="text-[#0D9488]">
                  {formatCurrency(loan.recovery_amount, currency)}
                </strong>{' '}
                · Recovery Rate: <strong>{loan.recovery_rate}%</strong>
              </div>
            </div>
          )}

          {/* Segmentation Rule Trace */}
          <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl flex items-center justify-between gap-4 text-xs">
            <div>
              <div className="font-bold text-slate-900">
                Assigned Segment: {loan.customer_segment}
              </div>
              <div className="text-slate-600 font-mono mt-0.5">
                {loan.segment_rule_reason}
              </div>
            </div>
            <button
              onClick={() => {
                onClose();
                onFilterBySegment(loan.customer_segment);
              }}
              className="px-3 py-1.5 font-semibold text-white bg-[#1D4ED8] rounded-lg whitespace-nowrap cursor-pointer"
            >
              Filter Cohort
            </button>
          </div>

          {/* 12-Month Repayment Ledger */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h3 className="text-sm font-bold text-[#0F172A]">
                12-Month Installment & Repayment Schedule
              </h3>
              <span className="text-xs font-mono text-emerald-700 font-semibold">
                Cumulative Paid: {repaymentPct}%
              </span>
            </div>

            <div className="border border-slate-200 rounded-lg overflow-hidden">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                    <th className="py-2 px-3 font-semibold">Month</th>
                    <th className="py-2 px-3 font-semibold text-right">Scheduled</th>
                    <th className="py-2 px-3 font-semibold text-right">Actual Paid</th>
                    <th className="py-2 px-3 font-semibold text-right">Days Late</th>
                    <th className="py-2 px-3 font-semibold text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono">
                  {loan.repayment_history.map((m) => (
                    <tr key={m.month}>
                      <td className="py-2 px-3 text-slate-900">{m.month}</td>
                      <td className="py-2 px-3 text-right text-slate-600">
                        {formatCurrency(m.scheduledAmount, currency)}
                      </td>
                      <td className="py-2 px-3 text-right font-semibold text-slate-900">
                        {formatCurrency(m.actualPaidAmount, currency)}
                      </td>
                      <td className="py-2 px-3 text-right text-slate-600">
                        {m.daysLate}d
                      </td>
                      <td className="py-2 px-3 text-right font-sans">
                        <span
                          className={`px-2 py-0.5 rounded font-semibold text-[11px] ${
                            m.status === 'On Time'
                              ? 'bg-emerald-50 text-emerald-700'
                              : m.status === 'Partial'
                                ? 'bg-amber-50 text-amber-800'
                                : 'bg-red-50 text-red-700'
                          }`}
                        >
                          {m.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
