/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  Search,
  RotateCcw,
  ArrowUpDown,
  Eye,
  Download,
  SlidersHorizontal,
  ShieldCheck,
} from 'lucide-react';
import {
  CustomerSegmentName,
  EmploymentLength,
  LoanGrade,
  LoanRecord,
  LoanStatus,
  LoanType,
  PortfolioFilterState,
  RuleRiskTier,
} from '../types/credit';
import {
  LOAN_GRADES,
  LOAN_PURPOSES,
  serializeLoansToCSV,
} from '../utils/analyticsEngine';
import {
  CurrencyCode,
  formatCurrency,
} from '../utils/formatters';

interface LoanPortfolioViewProps {
  allRecords: LoanRecord[];
  filteredRecords: LoanRecord[];
  filters: PortfolioFilterState;
  currency?: CurrencyCode;
  onUpdateFilters: (patch: Partial<PortfolioFilterState>) => void;
  onResetFilters: () => void;
  onSelectLoan: (loan: LoanRecord) => void;
}

type SortField =
  | 'loan_id'
  | 'principal_amount'
  | 'outstanding_balance'
  | 'interest_rate'
  | 'debt_to_income'
  | 'days_past_due'
  | 'credit_score';

export const LoanPortfolioView: React.FC<LoanPortfolioViewProps> = ({
  allRecords,
  filteredRecords,
  filters,
  currency = 'INR',
  onUpdateFilters,
  onResetFilters,
  onSelectLoan,
}) => {
  const [sortField, setSortField] = useState<SortField>('days_past_due');
  const [sortDirection, setSortDirection] = useState<'asc' | 'desc'>('desc');
  const [currentPage, setCurrentPage] = useState<number>(1);
  const [anonymizePII, setAnonymizePII] = useState<boolean>(true);
  const [visibleColumns, setVisibleColumns] = useState<{
    grade: boolean;
    purpose: boolean;
    rate: boolean;
    income: boolean;
    dti: boolean;
    employment: boolean;
    defaultFlag: boolean;
  }>({
    grade: true,
    purpose: true,
    rate: true,
    income: true,
    dti: true,
    employment: true,
    defaultFlag: true,
  });

  const pageSize = 20;

  const sortedRecords = useMemo(() => {
    const copy = [...filteredRecords];
    copy.sort((a, b) => {
      const valA = a[sortField];
      const valB = b[sortField];
      if (typeof valA === 'string' && typeof valB === 'string') {
        return sortDirection === 'asc'
          ? valA.localeCompare(valB)
          : valB.localeCompare(valA);
      }
      return sortDirection === 'asc'
        ? (valA as number) - (valB as number)
        : (valB as number) - (valA as number);
    });
    return copy;
  }, [filteredRecords, sortField, sortDirection]);

  const totalPages = Math.max(1, Math.ceil(sortedRecords.length / pageSize));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedRecords = sortedRecords.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection((prev) => (prev === 'asc' ? 'desc' : 'asc'));
    } else {
      setSortField(field);
      setSortDirection('desc');
    }
  };

  const handleExportFilteredCSV = () => {
    const csv = serializeLoansToCSV(sortedRecords);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `CREDITVISION_data_explorer_${sortedRecords.length}_loans.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Page 9 Header: Data Explorer */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#1D4ED8] mb-1">
              DATA & REPORTING · PAGE 9 DATA EXPLORER
            </div>
            <h1 className="text-2xl font-bold text-[#0F172A] tracking-tight">
              Institutional Loan Dataset Explorer
            </h1>
            <p className="text-sm text-slate-600 mt-0.5">
              Showing{' '}
              <span className="font-mono font-semibold text-slate-900">
                {filteredRecords.length}
              </span>{' '}
              of{' '}
              <span className="font-mono font-semibold text-slate-900">
                {allRecords.length}
              </span>{' '}
              facilities with multi-column filtering, sorting, column visibility controls, and PII anonymization.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={() => setAnonymizePII((p) => !p)}
              className={`flex items-center gap-1.5 px-3 py-2 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
                anonymizePII
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-slate-100 text-slate-700 border-slate-300'
              }`}
              title="Toggle PII Anonymization (Section 14 & 22 Security Standard)"
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>
                {anonymizePII ? 'PII Anonymized (BRW-ID)' : 'Showing Entity Names'}
              </span>
            </button>

            <button
              onClick={handleExportFilteredCSV}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E3A8A] rounded-lg transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Download Filtered ({filteredRecords.length})</span>
            </button>

            <button
              onClick={() => {
                onResetFilters();
                setCurrentPage(1);
              }}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-100 cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset All</span>
            </button>
          </div>
        </div>

        {/* Filter Controls Grid */}
        <div className="pt-4 grid grid-cols-1 md:grid-cols-2 lg:grid-cols-6 gap-3">
          {/* Search */}
          <div className="lg:col-span-2">
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Search Loan ID, Borrower Token, or Grade
            </label>
            <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={filters.searchQuery}
                onChange={(e) => {
                  onUpdateFilters({ searchQuery: e.target.value });
                  setCurrentPage(1);
                }}
                placeholder="LN-10001, BRW-IN-80001..."
                className="w-full pl-9 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:border-[#1D4ED8]"
              />
            </div>
          </div>

          {/* Loan Grade */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Loan Grade
            </label>
            <select
              value={filters.loanGrade}
              onChange={(e) => {
                onUpdateFilters({
                  loanGrade: e.target.value as LoanGrade | 'ALL',
                });
                setCurrentPage(1);
              }}
              className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg"
            >
              <option value="ALL">All Grades (A–G)</option>
              {LOAN_GRADES.map((g) => (
                <option key={g} value={g}>
                  Grade {g}
                </option>
              ))}
            </select>
          </div>

          {/* Loan Purpose */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Loan Purpose
            </label>
            <select
              value={filters.loanType}
              onChange={(e) => {
                onUpdateFilters({
                  loanType: e.target.value as LoanType | 'ALL',
                });
                setCurrentPage(1);
              }}
              className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg"
            >
              <option value="ALL">All Purposes</option>
              {LOAN_PURPOSES.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>

          {/* Employment Length */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Employment Length
            </label>
            <select
              value={filters.employmentLength}
              onChange={(e) => {
                onUpdateFilters({
                  employmentLength: e.target.value as EmploymentLength | 'ALL',
                });
                setCurrentPage(1);
              }}
              className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg"
            >
              <option value="ALL">All Tenures</option>
              <option value="< 1 year">&lt; 1 year</option>
              <option value="1-3 years">1-3 years</option>
              <option value="3-5 years">3-5 years</option>
              <option value="5-10 years">5-10 years</option>
              <option value="10+ years">10+ years</option>
            </select>
          </div>

          {/* Default Indicator */}
          <div>
            <label className="block text-[11px] font-semibold text-slate-600 mb-1">
              Default Indicator
            </label>
            <select
              value={filters.defaultStatus}
              onChange={(e) => {
                onUpdateFilters({
                  defaultStatus: e.target.value as
                    | 'ALL'
                    | 'DEFAULTED'
                    | 'NON_DEFAULTED',
                });
                setCurrentPage(1);
              }}
              className="w-full px-2.5 py-1.5 text-xs bg-slate-50 border border-slate-300 rounded-lg"
            >
              <option value="ALL">All (0 & 1)</option>
              <option value="NON_DEFAULTED">0 — Non-Defaulted</option>
              <option value="DEFAULTED">1 — Defaulted (90+ DPD)</option>
            </select>
          </div>
        </div>

        {/* Column Visibility Toggle Strip */}
        <div className="mt-4 pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3 text-xs">
          <div className="flex flex-wrap items-center gap-3">
            <span className="font-semibold text-slate-500 flex items-center gap-1">
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Visible Columns:</span>
            </span>
            {(
              [
                { key: 'grade', label: 'Loan Grade' },
                { key: 'purpose', label: 'Loan Purpose' },
                { key: 'rate', label: 'Interest Rate' },
                { key: 'income', label: 'Annual Income' },
                { key: 'dti', label: 'DTI Ratio' },
                { key: 'employment', label: 'Employment Length' },
                { key: 'defaultFlag', label: 'Default Indicator' },
              ] as const
            ).map((col) => (
              <label
                key={col.key}
                className="inline-flex items-center gap-1.5 text-slate-700 cursor-pointer select-none"
              >
                <input
                  type="checkbox"
                  checked={visibleColumns[col.key]}
                  onChange={(e) =>
                    setVisibleColumns((prev) => ({
                      ...prev,
                      [col.key]: e.target.checked,
                    }))
                  }
                  className="rounded border-slate-300 text-[#1D4ED8]"
                />
                <span>{col.label}</span>
              </label>
            ))}
          </div>

          <label className="inline-flex items-center gap-1.5 font-semibold text-amber-800 cursor-pointer">
            <input
              type="checkbox"
              checked={filters.onlyDelinquent}
              onChange={(e) => {
                onUpdateFilters({ onlyDelinquent: e.target.checked });
                setCurrentPage(1);
              }}
              className="rounded border-slate-300 text-[#1D4ED8]"
            />
            <span>Only Delinquent (30+ DPD)</span>
          </label>
        </div>
      </div>

      {/* Data Explorer Table */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-600">
                <th
                  onClick={() => handleSort('loan_id')}
                  className="py-3 px-4 font-semibold cursor-pointer hover:text-slate-900 whitespace-nowrap"
                >
                  <span className="inline-flex items-center gap-1">
                    <span>Loan ID</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </span>
                </th>
                <th className="py-3 px-4 font-semibold whitespace-nowrap">
                  Borrower Record
                </th>
                <th
                  onClick={() => handleSort('principal_amount')}
                  className="py-3 px-4 font-semibold text-right cursor-pointer hover:text-slate-900 whitespace-nowrap"
                >
                  <span className="inline-flex items-center gap-1">
                    <span>Loan Amount</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </span>
                </th>
                {visibleColumns.grade && (
                  <th className="py-3 px-3 font-semibold text-center whitespace-nowrap">
                    Grade
                  </th>
                )}
                {visibleColumns.purpose && (
                  <th className="py-3 px-3 font-semibold whitespace-nowrap">
                    Loan Purpose
                  </th>
                )}
                {visibleColumns.rate && (
                  <th
                    onClick={() => handleSort('interest_rate')}
                    className="py-3 px-3 font-semibold text-right cursor-pointer hover:text-slate-900 whitespace-nowrap"
                  >
                    <span className="inline-flex items-center gap-1">
                      <span>Interest Rate</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </span>
                  </th>
                )}
                {visibleColumns.income && (
                  <th className="py-3 px-3 font-semibold text-right whitespace-nowrap">
                    Annual Income
                  </th>
                )}
                {visibleColumns.dti && (
                  <th
                    onClick={() => handleSort('debt_to_income')}
                    className="py-3 px-3 font-semibold text-right cursor-pointer hover:text-slate-900 whitespace-nowrap"
                  >
                    <span className="inline-flex items-center gap-1">
                      <span>DTI</span>
                      <ArrowUpDown className="w-3 h-3" />
                    </span>
                  </th>
                )}
                {visibleColumns.employment && (
                  <th className="py-3 px-3 font-semibold whitespace-nowrap">
                    Employment
                  </th>
                )}
                <th
                  onClick={() => handleSort('days_past_due')}
                  className="py-3 px-3 font-semibold text-right cursor-pointer hover:text-slate-900 whitespace-nowrap"
                >
                  <span className="inline-flex items-center gap-1">
                    <span>DPD</span>
                    <ArrowUpDown className="w-3 h-3" />
                  </span>
                </th>
                {visibleColumns.defaultFlag && (
                  <th className="py-3 px-3 font-semibold text-center whitespace-nowrap">
                    Default Indicator
                  </th>
                )}
                <th className="py-3 px-4 font-semibold text-right whitespace-nowrap">
                  Inspect
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {paginatedRecords.map((loan) => (
                <tr
                  key={loan.loan_id}
                  onClick={() => onSelectLoan(loan)}
                  className="hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <td className="py-3 px-4 font-mono font-semibold text-[#1D4ED8] whitespace-nowrap">
                    {loan.loan_id}
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    <div className="font-semibold text-slate-900 font-mono">
                      {anonymizePII
                        ? loan.anonymized_borrower_id
                        : loan.borrower_name}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {loan.customer_segment} · Score {loan.credit_score}
                    </div>
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                    <div className="font-semibold text-slate-900">
                      {formatCurrency(loan.principal_amount, currency)}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      Bal: {formatCurrency(loan.outstanding_balance, currency)}
                    </div>
                  </td>
                  {visibleColumns.grade && (
                    <td className="py-3 px-3 text-center whitespace-nowrap">
                      <span className="inline-flex items-center justify-center w-6 h-6 rounded bg-slate-100 font-mono font-bold text-[#0F172A]">
                        {loan.loan_grade}
                      </span>
                    </td>
                  )}
                  {visibleColumns.purpose && (
                    <td className="py-3 px-3 text-slate-700 whitespace-nowrap">
                      {loan.loan_type}
                    </td>
                  )}
                  {visibleColumns.rate && (
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-[#1D4ED8] font-semibold whitespace-nowrap">
                      {loan.interest_rate}%
                    </td>
                  )}
                  {visibleColumns.income && (
                    <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-700 whitespace-nowrap">
                      {formatCurrency(loan.annual_income, currency)}
                    </td>
                  )}
                  {visibleColumns.dti && (
                    <td className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                      <span
                        className={
                          loan.debt_to_income > 45
                            ? 'text-red-700 font-semibold'
                            : 'text-slate-800'
                        }
                      >
                        {loan.debt_to_income}%
                      </span>
                    </td>
                  )}
                  {visibleColumns.employment && (
                    <td className="py-3 px-3 text-slate-600 whitespace-nowrap">
                      {loan.employment_length}
                    </td>
                  )}
                  <td className="py-3 px-3 text-right font-mono tabular-nums whitespace-nowrap">
                    <span
                      className={
                        loan.days_past_due >= 90
                          ? 'text-red-700 font-bold'
                          : loan.days_past_due >= 30
                            ? 'text-amber-700 font-semibold'
                            : 'text-emerald-700'
                      }
                    >
                      {loan.days_past_due}d
                    </span>
                  </td>
                  {visibleColumns.defaultFlag && (
                    <td className="py-3 px-3 text-center font-mono whitespace-nowrap">
                      {loan.default_indicator === 1 ? (
                        <span className="px-2 py-0.5 rounded bg-red-50 text-red-700 font-semibold">
                          1 (Default)
                        </span>
                      ) : (
                        <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 font-semibold">
                          0 (Current)
                        </span>
                      )}
                    </td>
                  )}
                  <td className="py-3 px-4 text-right whitespace-nowrap">
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectLoan(loan);
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold text-[#1D4ED8] bg-blue-50 hover:bg-blue-100 rounded transition-colors cursor-pointer"
                    >
                      <Eye className="w-3.5 h-3.5" />
                      <span>Detail</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 flex items-center justify-between text-xs text-slate-600">
          <div>
            Showing rows{' '}
            <span className="font-mono font-semibold text-slate-900">
              {sortedRecords.length === 0 ? 0 : (safePage - 1) * pageSize + 1}
            </span>{' '}
            to{' '}
            <span className="font-mono font-semibold text-slate-900">
              {Math.min(safePage * pageSize, sortedRecords.length)}
            </span>{' '}
            of{' '}
            <span className="font-mono font-semibold text-slate-900">
              {sortedRecords.length}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <button
              onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
              disabled={safePage <= 1}
              className="px-3 py-1.5 bg-white border border-slate-300 rounded font-medium disabled:opacity-40 cursor-pointer"
            >
              Previous
            </button>
            <span className="font-mono px-2">
              Page {safePage} / {totalPages}
            </span>
            <button
              onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
              disabled={safePage >= totalPages}
              className="px-3 py-1.5 bg-white border border-slate-300 rounded font-medium disabled:opacity-40 cursor-pointer"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
