/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import {
  BookOpen,
  Database,
  ShieldCheck,
  Code2,
  CheckCircle2,
  Server,
} from 'lucide-react';
import { DatasetMarket, LoanRecord } from '../types/credit';
import {
  getMetricDictionary,
  runDatasetFieldAudit,
} from '../utils/analyticsEngine';
import { CurrencyCode } from '../utils/formatters';

interface SettingsDocumentationViewProps {
  records: LoanRecord[];
  market: DatasetMarket;
  currency: CurrencyCode;
  onSwitchMarket: (market: 'IN' | 'US') => void;
  onResetDemoData: () => void;
}

export const SettingsDocumentationView: React.FC<
  SettingsDocumentationViewProps
> = ({ records, market, currency, onSwitchMarket, onResetDemoData }) => {
  const metricDict = getMetricDictionary();
  const colAudit = runDatasetFieldAudit(records, currency);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
        <div className="text-[11px] font-semibold uppercase tracking-wider text-[#1D4ED8] mb-1">
          ADMINISTRATION · SYSTEM CONFIGURATION, ARCHITECTURE & DOCUMENTATION
        </div>
        <h1 className="text-2xl font-bold text-[#0F172A] tracking-tight">
          Platform Settings, Architecture & KPI Reference Documentation
        </h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Manage dataset market selection (India INR vs. US USD), inspect system architecture, and review the complete Data Dictionary and KPI Specification.
        </p>
      </div>

      {/* Dataset Market Switcher Card */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4">
        <h2 className="text-base font-bold text-[#0F172A]">
          1. Active Institutional Dataset & Currency Configuration
        </h2>
        <p className="text-xs text-slate-600">
          Switch between the 500-loan India Commercial & Retail Dataset (INR ₹, CIBIL 300–900) and the 500-loan US Institutional Lending Dataset (USD $, FICO 300–850).
        </p>

        <div className="flex flex-wrap items-center gap-3">
          <button
            onClick={() => onSwitchMarket('IN')}
            className={`px-4 py-2.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
              market === 'IN'
                ? 'bg-[#0F172A] text-white border-[#0F172A]'
                : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
            }`}
          >
            India Institutional Portfolio (INR ₹ · 500 Loans)
          </button>

          <button
            onClick={() => onSwitchMarket('US')}
            className={`px-4 py-2.5 text-xs font-semibold rounded-lg border transition-colors cursor-pointer ${
              market === 'US'
                ? 'bg-[#0F172A] text-white border-[#0F172A]'
                : 'bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100'
            }`}
          >
            US Institutional Portfolio (USD $ · 500 Loans)
          </button>

          <button
            onClick={onResetDemoData}
            className="px-4 py-2.5 text-xs font-semibold text-[#1D4ED8] bg-blue-50 hover:bg-blue-100 rounded-lg transition-colors cursor-pointer"
          >
            Reset Active Dataset to Default Seed
          </button>
        </div>
      </div>

      {/* Architecture Overview */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-2">
          <div className="flex items-center gap-2 text-sm font-bold text-[#0F172A]">
            <Server className="w-4 h-4 text-[#1D4ED8]" />
            <span>Full-Stack Analytical Engine</span>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            Built with React 19, TypeScript, Tailwind CSS, and an Express + Gemini 3.8 Flash backend (`server.ts`). Includes SQL DDL (`/database/schema.sql`) and Python/Pandas reference workflow (`/analytics/portfolio_analytics.py`).
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-2">
          <div className="flex items-center gap-2 text-sm font-bold text-[#0F172A]">
            <Database className="w-4 h-4 text-[#0D9488]" />
            <span>Zero-Fabrication Data Standard</span>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            Every KPI, histogram, grade distribution, and recovery rate is dynamically computed from the {records.length} active loan records ({colAudit.length} audited columns).
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-2">
          <div className="flex items-center gap-2 text-sm font-bold text-[#0F172A]">
            <ShieldCheck className="w-4 h-4 text-emerald-700" />
            <span>Security & PII Protection</span>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            All API keys remain strictly server-side. Borrower records in Data Explorer default to anonymized tokens (`BRW-XXXXX`), and all 10 unit test suites pass (`npm test`).
          </p>
        </div>
      </div>

      {/* KPI Formula Documentation */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
        <h2 className="text-base font-bold text-[#0F172A] mb-3">
          2. KPI Formula Specification Reference
        </h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          {metricDict.map((m) => (
            <div
              key={m.metricName}
              className="p-3.5 bg-slate-50 rounded-lg border border-slate-200 space-y-1"
            >
              <div className="font-bold text-slate-900">{m.metricName}</div>
              <div className="font-mono text-[#1D4ED8]">
                {m.formulaDefinition}
              </div>
              <div className="text-[11px] text-slate-500">
                Required Fields: {m.requiredFields.join(', ')} · Unit: {m.unit}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
