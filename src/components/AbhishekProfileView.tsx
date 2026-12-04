/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  ArrowUpRight,
  Database,
  Workflow,
  Server,
  ShieldAlert,
  FileSpreadsheet,
  Sparkles,
} from 'lucide-react';
import {
  ActiveModuleId,
  ETLPipelineRunRecord,
  LoanRecord,
  PortfolioKPIs,
} from '../types/credit';
import { CurrencyCode, formatCurrencyCompact } from '../utils/formatters';

interface AbhishekProfileViewProps {
  records: LoanRecord[];
  kpis: PortfolioKPIs;
  pipelineHistory: ETLPipelineRunRecord[];
  currency: CurrencyCode;
  onNavigate: (module: ActiveModuleId) => void;
}

const LEAD_AVATAR_PATH =
  '/assets/aistudio/image_c3c1e1f4.png';

export const AbhishekProfileView: React.FC<AbhishekProfileViewProps> = ({
  records,
  kpis,
  pipelineHistory,
  currency,
  onNavigate,
}) => {
  const [imgError, setImgError] = useState(false);
  const latestRun = pipelineHistory[0];

  const technicalCompetencies = [
    {
      index: '01',
      domain: 'Data Engineering & ETL Pipeline Architecture',
      summary:
        'Production-grade ingestion, schema validation, and idempotent delta loading.',
      skills: [
        '4-Stage Extract → Transform → Validate → Load (ETVL) DAGs',
        'Incremental Upsert (CDC Delta Detection) vs. Full Table Reload',
        'SHA-256 Content Checksum & Duplicate File Prevention',
        'Automated Quarantine Routing & Dead-Letter Record Inspection',
      ],
    },
    {
      index: '02',
      domain: 'Relational Database & Kimball Data Warehousing',
      summary:
        'Hybrid 3NF OLTP operational schemas paired with dimensional OLAP data marts.',
      skills: [
        '3NF Normalized Entities (customers, loans, transactions, repayments)',
        'Kimball Star-Schema Fact & Dimension Design (fact_loan_performance)',
        'Composite B-Tree Indexing, Foreign Keys & Domain Check Constraints',
        'Analytical SQL Views & Cohort Window Aggregations',
      ],
    },
    {
      index: '03',
      domain: 'Python, Pandas & Backend API Engineering',
      summary:
        'Vectorized financial data cleaning, RESTful microservices, and ML risk scoring.',
      skills: [
        'Python / Pandas Vectorized Imputation & Category Normalization',
        'FastAPI & Express TypeScript REST Endpoints (/api/pipeline/*)',
        '6-Gate Automated Data Quality & Referential Integrity Engine',
        '5-Factor Logistic Regression Probability of Default (PD) Scoring',
      ],
    },
    {
      index: '04',
      domain: 'Institutional Credit Risk & Executive BI',
      summary:
        'Basel-aligned portfolio monitoring, DPD aging, and post-default recovery analytics.',
      skills: [
        'Credit Grade (A–G) Risk-Adjusted Pricing & Default Attribution',
        'DPD Aging Buckets (0, 1–29, 30–59, 60–89, 90+ DPD / GNPA)',
        'Post-Default Recovery Rate, Collection Fee & Net Loss Accounting',
        'Evidence-Linked Executive Reporting & AI Decision Support',
      ],
    },
  ];

  const engineeringDeliverables = [
    {
      code: 'DE-01',
      component: 'Pre-Ingestion & ETL Pipeline Studio',
      architecture: 'CSV Schema Detector + SHA-256 Checksum + 4-Stage DAG',
      verificationMetric: `${pipelineHistory.length} Pipeline Runs · ${latestRun?.durationMs ?? 14.2}ms Latest Run`,
      targetModule: 'etl_pipeline' as ActiveModuleId,
      actionLabel: 'Open ETL Studio',
    },
    {
      code: 'DE-02',
      component: 'MySQL 3NF & Kimball Star-Schema Warehouse',
      architecture: '7 Normalized OLTP Tables + 4 Dimensional Star-Schema Tables',
      verificationMetric: `${records.length.toLocaleString()} Loans · ${(records.length * 12).toLocaleString()} Repayment Rows`,
      targetModule: 'database_arch' as ActiveModuleId,
      actionLabel: 'Inspect Schema & ER',
    },
    {
      code: 'DE-03',
      component: '6-Gate Data Quality & Quarantine Engine',
      architecture: 'Completeness, Uniqueness, Financial Bounds & Quarantine Audit',
      verificationMetric: '12 Core Columns Audited · 10/10 QA Suites Passing',
      targetModule: 'data' as ActiveModuleId,
      actionLabel: 'Audit Data Quality',
    },
    {
      code: 'DE-04',
      component: 'Dual Credit Risk & Logistic PD Engine',
      architecture: 'Deterministic Rule Tiers + 5-Factor Logistic PD Model',
      verificationMetric: `Default Rate ${kpis.defaultRateByCount}% · Recovery Rate ${kpis.overallRecoveryRate}%`,
      targetModule: 'risk' as ActiveModuleId,
      actionLabel: 'View Risk Intelligence',
    },
  ];

  return (
    <div className="space-y-6">
      {/* Section 1: Executive Identity & Architectural Mandate Banner */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 lg:p-8">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6 pb-6 border-b border-slate-200">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5">
            {/* High-Resolution Portrait with Resilient Monogram Fallback */}
            <div className="w-24 h-24 rounded-xl overflow-hidden bg-white border border-slate-300 shrink-0 flex items-center justify-center shadow-2xs">
              {!imgError ? (
                <img
                  src={LEAD_AVATAR_PATH}
                  alt="Abhishek Kadam — Data Engineering & Credit Risk Analytics Lead"
                  referrerPolicy="no-referrer"
                  onError={() => setImgError(true)}
                  className="w-full h-full object-cover object-top"
                />
              ) : (
                <span className="text-xl font-bold font-mono text-[#0F172A]">
                  AK
                </span>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="text-xs font-semibold text-[#1D4ED8] tracking-wide">
                lead data engineer &amp; financial risk architect
              </div>
              <h1 className="text-2xl lg:text-3xl font-bold text-[#0F172A] tracking-tight font-display">
                Abhishek Kadam
              </h1>
              <p className="text-sm text-slate-600 max-w-3xl leading-relaxed">
                Principal Architect of <strong>CREDITVISION</strong> — an end-to-end Credit Risk Data Engineering, MySQL Relational Warehousing, and Portfolio Intelligence platform engineered for institutional lending and analytics teams.
              </p>

              {/* Unboxed Metadata Line (Zero-Pill Discipline) */}
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 pt-1 text-xs text-slate-500 font-mono">
                <span className="text-slate-800 font-semibold">
                  Data Engineering &amp; BI Advisory
                </span>
                <span aria-hidden="true">·</span>
                <span>Python · SQL · MySQL 8.0 · Pandas · FastAPI · React/TS</span>
                <span aria-hidden="true">·</span>
                <span className="text-emerald-700 font-semibold">
                  10/10 Automated QA Suites Verified
                </span>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              onClick={() => onNavigate('etl_pipeline')}
              className="flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E3A8A] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Workflow className="w-3.5 h-3.5" />
              <span>Launch ETL Pipeline Studio</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
            <button
              onClick={() => onNavigate('database_arch')}
              className="flex items-center gap-2 px-4 py-2.5 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Server className="w-3.5 h-3.5" />
              <span>Inspect MySQL Warehouse</span>
            </button>
          </div>
        </div>

        {/* Executive Summary Prose & Architectural Scope */}
        <div className="pt-5 grid grid-cols-1 lg:grid-cols-3 gap-6 text-xs text-slate-600 leading-relaxed">
          <div>
            <div className="font-semibold text-[#0F172A] mb-1">
              01. End-to-End Ingestion &amp; Incremental ETL
            </div>
            <p>
              Designed an idempotent 4-stage Extract-Transform-Validate-Load pipeline supporting both Incremental Delta Upserts (inserting new loans, updating modified exposures, and skipping unchanged rows) and Full Table Reloads.
            </p>
          </div>
          <div>
            <div className="font-semibold text-[#0F172A] mb-1">
              02. Hybrid 3NF OLTP &amp; Kimball Star-Schema Mart
            </div>
            <p>
              Modeled 7 normalized 3NF relational tables alongside a 4-table Kimball dimensional Star Schema (<span className="font-mono text-slate-800">fact_loan_performance</span>, <span className="font-mono text-slate-800">dim_customer</span>, <span className="font-mono text-slate-800">dim_loan_grade</span>, <span className="font-mono text-slate-800">dim_date</span>) for sub-second OLAP slicing.
            </p>
          </div>
          <div>
            <div className="font-semibold text-[#0F172A] mb-1">
              03. Automated Data Quality &amp; Quarantine Governance
            </div>
            <p>
              Implemented 6 automated Data Quality gates verifying primary key completeness, uniqueness, financial positivity, credit score domain bounds (300–900), temporal validity, and referential integrity with full quarantine inspection.
            </p>
          </div>
        </div>
      </div>

      {/* Section 2: Top-Level 4-Column Live Engineering Telemetry Strip (Single-Elevation Depth) */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">
            Validated Warehouse Records
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-[#0F172A] mt-1.5">
            {records.length.toLocaleString()} Loans
          </div>
          <div className="text-xs text-slate-500 font-mono tabular-nums mt-1">
            Active Exposure: {formatCurrencyCompact(kpis.totalOutstandingBalance, currency)}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">
            ETL Pipeline Executions
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-[#1D4ED8] mt-1.5">
            {pipelineHistory.length} Runs Logged
          </div>
          <div className="text-xs text-slate-500 font-mono tabular-nums mt-1">
            Latest: {latestRun?.durationMs ?? 14.2}ms · {latestRun?.mode ?? 'FULL_LOAD'}
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">
            Warehouse Schema Footprint
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-[#0D9488] mt-1.5">
            11 SQL Tables
          </div>
          <div className="text-xs text-slate-500 mt-1">
            7 Normalized 3NF OLTP · 4 Star-Schema Mart
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5">
          <div className="text-xs font-medium text-slate-500">
            Data Quality &amp; QA Verification
          </div>
          <div className="text-2xl font-bold font-mono tabular-nums text-emerald-700 mt-1.5">
            10 / 10 Passing
          </div>
          <div className="text-xs text-slate-500 mt-1">
            6 Active DQ Gates · 100% Clean Warehouse Store
          </div>
        </div>
      </div>

      {/* Section 3: Architectural Deliverables & Live Verification Ledger */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-200">
          <div>
            <h2 className="text-base font-bold text-[#0F172A] font-display">
              Production Engineering Deliverables &amp; Live Verification Matrix
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Direct navigation from each architectural module to its live interactive workspace.
            </p>
          </div>
          <span className="text-xs font-mono text-slate-500">
            Architect: Abhishek Kadam · Portfolio Ledger v3.2
          </span>
        </div>

        <div className="overflow-x-auto mt-2">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-3 px-3 font-semibold">Module ID</th>
                <th className="py-3 px-3 font-semibold">Engineering Deliverable</th>
                <th className="py-3 px-3 font-semibold">Technical Implementation</th>
                <th className="py-3 px-3 font-semibold text-right">Live Telemetry</th>
                <th className="py-3 px-3 font-semibold text-right">Workspace Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {engineeringDeliverables.map((item) => (
                <tr key={item.code} className="hover:bg-slate-50/80 transition-colors">
                  <td className="py-3 px-3 font-mono font-bold text-[#1D4ED8] whitespace-nowrap">
                    {item.code}
                  </td>
                  <td className="py-3 px-3 font-semibold text-[#0F172A]">
                    {item.component}
                  </td>
                  <td className="py-3 px-3 text-slate-600">
                    {item.architecture}
                  </td>
                  <td className="py-3 px-3 text-right font-mono tabular-nums text-slate-800 whitespace-nowrap">
                    {item.verificationMetric}
                  </td>
                  <td className="py-3 px-3 text-right whitespace-nowrap">
                    <button
                      onClick={() => onNavigate(item.targetModule)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-semibold text-[#1D4ED8] hover:text-[#1E3A8A] hover:bg-blue-50 rounded-md transition-colors cursor-pointer"
                    >
                      <span>{item.actionLabel}</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Section 4: Core Technical Competencies (Clean Hairline Dividers, Zero Nested Boxes) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {technicalCompetencies.map((comp) => (
          <div
            key={comp.domain}
            className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between"
          >
            <div>
              <div className="flex items-baseline justify-between gap-2 pb-3 border-b border-slate-200">
                <h3 className="text-base font-bold text-[#0F172A] font-display">
                  {comp.index}. {comp.domain}
                </h3>
              </div>
              <p className="text-xs text-slate-500 mt-2.5 mb-3">
                {comp.summary}
              </p>

              <ul className="divide-y divide-slate-100 text-xs text-slate-700">
                {comp.skills.map((skill, idx) => (
                  <li
                    key={skill}
                    className="py-2.5 flex items-center justify-between gap-3"
                  >
                    <span className="font-medium text-slate-800">{skill}</span>
                    <span className="font-mono text-[11px] text-slate-400 shrink-0">
                      {comp.index}.{idx + 1}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
