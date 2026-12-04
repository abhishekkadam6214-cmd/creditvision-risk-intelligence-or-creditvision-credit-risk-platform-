/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  Database,
  Server,
  Layers,
  Key,
  CheckCircle2,
  Code2,
  Download,
} from 'lucide-react';
import { ETLPipelineRunRecord, LoanRecord } from '../types/credit';

interface DatabaseArchitectureViewProps {
  records: LoanRecord[];
  pipelineHistory: ETLPipelineRunRecord[];
}

export const DatabaseArchitectureView: React.FC<
  DatabaseArchitectureViewProps
> = ({ records, pipelineHistory }) => {
  const [selectedTab, setSelectedTab] = useState<
    'oltp' | 'star' | 'powerbi' | 'api'
  >('oltp');
  const [apiTestOutput, setApiTestOutput] = useState<string>('');

  const distinctCustomers = useMemo(
    () => new Set(records.map((r) => r.customer_id)).size,
    [records]
  );
  const totalRepaymentRows = useMemo(
    () => records.reduce((s, r) => s + r.repayment_history.length, 0),
    [records]
  );
  const totalQualityChecks = useMemo(
    () =>
      pipelineHistory.reduce((s, r) => s + (r.qualityChecks?.length || 0), 0),
    [pipelineHistory]
  );

  const oltpTables = [
    {
      tableName: 'customers',
      entityRole: 'Core Borrower Master (3NF Normalized)',
      primaryKey: 'customer_id VARCHAR(32) PK',
      foreignKeys: 'None (Parent Entity)',
      indexes: 'idx_customers_segment, idx_customers_score, uk_anonymized_id',
      liveRowCount: distinctCustomers,
    },
    {
      tableName: 'loans',
      entityRole: 'Originated Credit Facilities Ledger',
      primaryKey: 'loan_id VARCHAR(32) PK',
      foreignKeys: 'customer_id REFERENCES customers(customer_id)',
      indexes: 'idx_loans_customer, idx_loans_grade, idx_loans_status, idx_loans_dpd',
      liveRowCount: records.length,
    },
    {
      tableName: 'transactions',
      entityRole: 'Disbursement, Installment & Recovery Ledger',
      primaryKey: 'transaction_id VARCHAR(40) PK',
      foreignKeys: 'loan_id REFERENCES loans(loan_id)',
      indexes: 'idx_tx_loan_date, uk_reference_hash',
      liveRowCount: totalRepaymentRows + records.length,
    },
    {
      tableName: 'repayments',
      entityRole: 'Monthly Billing & Installment Schedule',
      primaryKey: 'repayment_id BIGINT AUTO_INCREMENT PK',
      foreignKeys: 'loan_id REFERENCES loans(loan_id) ON DELETE CASCADE',
      indexes: 'uk_loan_billing_month (loan_id, billing_month), idx_repay_status',
      liveRowCount: totalRepaymentRows,
    },
    {
      tableName: 'credit_risk',
      entityRole: 'Dual Rule-Based & Logistic PD Scoring Store',
      primaryKey: 'loan_id VARCHAR(32) PK',
      foreignKeys: 'loan_id REFERENCES loans(loan_id) ON DELETE CASCADE',
      indexes: 'idx_risk_rule_tier, idx_risk_ml_tier, idx_expected_loss',
      liveRowCount: records.length,
    },
    {
      tableName: 'pipeline_runs',
      entityRole: 'ETL Execution & Incremental Load Telemetry',
      primaryKey: 'run_id VARCHAR(32) PK',
      foreignKeys: 'None (Audit Metadata)',
      indexes: 'idx_pipeline_started_at, idx_pipeline_checksum',
      liveRowCount: pipelineHistory.length,
    },
    {
      tableName: 'data_quality_results',
      entityRole: 'Data Quality Gate & Quarantine Audit Results',
      primaryKey: 'dq_result_id BIGINT AUTO_INCREMENT PK',
      foreignKeys: 'run_id REFERENCES pipeline_runs(run_id)',
      indexes: 'idx_dq_run_id, idx_dq_status',
      liveRowCount: totalQualityChecks,
    },
  ];

  const handleTestEndpoint = async (endpoint: string) => {
    try {
      const res = await fetch(endpoint);
      const data = await res.json();
      setApiTestOutput(JSON.stringify(data, null, 2).slice(0, 1600));
    } catch (e) {
      setApiTestOutput(`Error calling ${endpoint}: ${String(e)}`);
    }
  };

  const handleExportFactTableCSV = () => {
    const headers = [
      'loan_fact_sk',
      'loan_id',
      'customer_id',
      'loan_grade',
      'origination_date_sk',
      'loan_purpose',
      'principal_amount',
      'outstanding_balance',
      'overdue_amount',
      'total_scheduled_amount',
      'total_repaid_amount',
      'recovery_amount',
      'days_past_due',
      'default_indicator',
      'rule_risk_score',
      'ml_default_probability',
      'expected_loss',
    ];
    const rows = [headers.join(',')];
    records.forEach((r, idx) => {
      rows.push(
        [
          idx + 1,
          r.loan_id,
          r.customer_id,
          r.loan_grade,
          r.origination_date.replace(/-/g, ''),
          `"${r.loan_type}"`,
          r.principal_amount,
          r.outstanding_balance,
          r.overdue_amount,
          r.total_scheduled_to_date,
          r.total_repaid_amount,
          r.recovery_amount,
          r.days_past_due,
          r.default_indicator,
          r.rule_risk_score,
          r.ml_default_probability,
          r.expected_loss,
        ].join(',')
      );
    });
    const blob = new Blob([rows.join('\n')], {
      type: 'text/csv;charset=utf-8;',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `powerbi_fact_loan_performance_${records.length}_rows.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="text-xs font-semibold text-[#1D4ED8] mb-1">
          Data Engineering · MySQL 3NF Relational &amp; Kimball Star-Schema Warehouse
        </div>
        <h1 className="text-2xl font-bold text-[#0F172A] tracking-tight font-display">
          Relational Database Schema (3NF OLTP), Star-Schema Mart &amp; Power BI Feeds
        </h1>
        <p className="text-sm text-slate-600 mt-0.5">
          Documents the 7 normalized MySQL entities (`customers`, `loans`, `transactions`, `repayments`, `credit_risk`, `pipeline_runs`, `data_quality_results`), Kimball Star-Schema Mart (`fact_loan_performance`), Power BI DAX measures, and FastAPI/REST endpoints.
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          <button
            onClick={() => setSelectedTab('oltp')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg whitespace-nowrap cursor-pointer ${
              selectedTab === 'oltp'
                ? 'bg-[#0F172A] text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            01. Normalized MySQL 3NF Schema &amp; ER Diagram
          </button>
          <button
            onClick={() => setSelectedTab('star')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg whitespace-nowrap cursor-pointer ${
              selectedTab === 'star'
                ? 'bg-[#0F172A] text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            02. Kimball Star-Schema Data Warehouse
          </button>
          <button
            onClick={() => setSelectedTab('powerbi')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg whitespace-nowrap cursor-pointer ${
              selectedTab === 'powerbi'
                ? 'bg-[#0F172A] text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            03. Power BI Star-Schema Feed &amp; DAX Measures
          </button>
          <button
            onClick={() => setSelectedTab('api')}
            className={`px-3.5 py-2 text-xs font-semibold rounded-lg whitespace-nowrap cursor-pointer ${
              selectedTab === 'api'
                ? 'bg-[#0F172A] text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            04. Live FastAPI / REST Endpoint Inspector
          </button>
        </div>
      </div>

      {selectedTab === 'oltp' && (
        <div className="space-y-6">
          {/* Live Relational Table Inventory */}
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="text-base font-bold text-[#0F172A] mb-1 font-display">
              Normalized MySQL 3NF Entities, Constraints &amp; Live Record Counts
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              All foreign keys, composite unique constraints, and B-Tree analytical indexes are defined in `/database/schema.sql`.
            </p>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 text-slate-500 bg-slate-50">
                    <th className="py-2.5 px-3 font-semibold">Table Name</th>
                    <th className="py-2.5 px-3 font-semibold">Entity Role</th>
                    <th className="py-2.5 px-3 font-semibold">Primary Key</th>
                    <th className="py-2.5 px-3 font-semibold">Foreign Key &amp; Constraints</th>
                    <th className="py-2.5 px-3 font-semibold">Indexes</th>
                    <th className="py-2.5 px-3 font-semibold text-right">Live Rows</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {oltpTables.map((t) => (
                    <tr key={t.tableName} className="hover:bg-slate-50">
                      <td className="py-2.5 px-3 font-mono font-bold text-[#1D4ED8]">
                        {t.tableName}
                      </td>
                      <td className="py-2.5 px-3 font-semibold text-slate-900">
                        {t.entityRole}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-slate-800">
                        {t.primaryKey}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-slate-600">
                        {t.foreignKeys}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[11px] text-[#0D9488]">
                        {t.indexes}
                      </td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums font-bold text-slate-900">
                        {t.liveRowCount.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Visual Entity-Relationship (ER) Diagram */}
          <div className="bg-white border border-slate-200 rounded-xl p-6">
            <h2 className="text-base font-bold text-[#0F172A] mb-3 font-display">
              Relational Entity-Relationship (ER) Cardinality Architecture
            </h2>
            <pre className="p-4 bg-[#0F172A] text-slate-100 rounded-xl font-mono text-xs overflow-x-auto leading-relaxed">
{`+----------------------------+          1 : N          +----------------------------+
|         customers          |------------------------>|           loans            |
+----------------------------+                         +----------------------------+
| PK customer_id VARCHAR(32) |                         | PK loan_id VARCHAR(32)     |
| UK anonymized_borrower_id  |                         | FK customer_id VARCHAR(32) |
|    borrower_name           |                         |    loan_type, loan_grade   |
|    customer_segment        |                         |    principal_amount        |
|    credit_score (300..900) |                         |    outstanding_balance     |
|    debt_to_income          |                         |    overdue_amount, dpd     |
+----------------------------+                         +-------------+--------------+
                                                                     |
              +------------------------------------------------------+----------------------------------+
              | 1 : N                                                | 1 : N                            | 1 : 1
              v                                                      v                                  v
+----------------------------+                         +----------------------------+     +----------------------------+
|        transactions        |                         |         repayments         |     |        credit_risk         |
+----------------------------+                         +----------------------------+     +----------------------------+
| PK transaction_id VARCHAR  |                         | PK repayment_id BIGINT     |     | PK/FK loan_id VARCHAR(32)  |
| FK loan_id VARCHAR(32)     |                         | FK loan_id VARCHAR(32)     |     |    rule_risk_score (0..100)|
|    transaction_type        |                         |    billing_month CHAR(7)   |     |    ml_default_probability  |
|    transaction_amount      |                         |    scheduled_amount        |     |    expected_loss           |
| UK reference_hash          |                         |    actual_paid_amount      |     |    recovery_amount         |
+----------------------------+                         +----------------------------+     +----------------------------+

+----------------------------+          1 : N          +----------------------------+
|       pipeline_runs        |------------------------>|    data_quality_results    |
+----------------------------+                         +----------------------------+
| PK run_id VARCHAR(32)      |                         | PK dq_result_id BIGINT     |
|    file_name, file_checksum|                         | FK run_id VARCHAR(32)      |
|    load_mode (FULL/UPSERT) |                         |    check_id, check_name    |
|    inserted / updated rows |                         |    passed_count / pass_rate|
+----------------------------+                         +----------------------------+`}
            </pre>
          </div>
        </div>
      )}

      {selectedTab === 'star' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-bold text-[#0F172A] font-display">
            Kimball Star-Schema Analytical Data Mart (`fact_loan_performance`)
          </h2>
          <p className="text-xs text-slate-600">
            For high-speed OLAP slicing across Credit Grades, Borrower Segments, Regions, and Vintage Dates, the ETL pipeline populates a Kimball Star Schema alongside the 3NF OLTP tables.
          </p>

          <pre className="p-4 bg-[#0F172A] text-teal-300 rounded-xl font-mono text-xs overflow-x-auto leading-relaxed">
{`                  +------------------------+
                  |     dim_customer       |
                  |------------------------|
                  | customer_key (SK)      |
                  | customer_id (NK)       |
                  | customer_segment       |
                  | credit_score_band      |
                  | income_bracket         |
                  +-----------+------------+
                              |
+-----------------------+     |     +------------------------+
|    dim_loan_grade     |     v     |        dim_date        |
|-----------------------|   +---+   |------------------------|
| grade_key (SK)        |-->| F |<--| date_key (YYYYMMDD)    |
| loan_grade (A..G)     |   | A |   | origination_quarter    |
| risk_pricing_tier     |   | C |   | origination_year       |
+-----------------------+   | T |   +------------------------+
                            +---+
                              ^
                              |
                  +-----------+------------+
                  | fact_loan_performance  |
                  |------------------------|
                  | loan_id (DD)           |
                  | customer_key (FK)      |
                  | grade_key (FK)         |
                  | origination_date_key   |
                  | principal_amount       |
                  | outstanding_balance    |
                  | overdue_amount         |
                  | expected_loss          |
                  | recovery_amount        |
                  | default_indicator      |
                  +------------------------+`}
          </pre>
        </div>
      )}

      {selectedTab === 'powerbi' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200">
            <div>
              <h2 className="text-base font-bold text-[#0F172A] font-display">
                Power BI Star-Schema Data Connector &amp; Verified DAX Measures
              </h2>
              <p className="text-xs text-slate-600 mt-0.5">
                Connect Power BI Desktop directly via <span className="font-mono text-[#1D4ED8]">GET /api/powerbi/star-schema-feed</span> or export the Star-Schema Fact table (`fact_loan_performance`) below.
              </p>
            </div>
            <button
              onClick={handleExportFactTableCSV}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E3A8A] rounded-lg whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export fact_loan_performance.csv ({records.length} Rows)</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
              <div className="font-bold text-[#0F172A]">
                DAX Measure 1 — Portfolio Default Rate %
              </div>
              <pre className="p-3 bg-[#0F172A] text-teal-300 rounded-lg font-mono text-[11px] overflow-x-auto">
{`Portfolio Default Rate % = 
DIVIDE(
    CALCULATE(COUNTROWS(fact_loan_performance), fact_loan_performance[default_indicator] = 1),
    COUNTROWS(fact_loan_performance),
    0
) * 100`}
              </pre>
            </div>

            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
              <div className="font-bold text-[#0F172A]">
                DAX Measure 2 — Portfolio At Risk (PAR 30+ %)
              </div>
              <pre className="p-3 bg-[#0F172A] text-teal-300 rounded-lg font-mono text-[11px] overflow-x-auto">
{`PAR 30 Exposure % = 
DIVIDE(
    CALCULATE(SUM(fact_loan_performance[outstanding_balance]), fact_loan_performance[days_past_due] >= 30),
    SUM(fact_loan_performance[outstanding_balance]),
    0
) * 100`}
              </pre>
            </div>

            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
              <div className="font-bold text-[#0F172A]">
                DAX Measure 3 — Cumulative Repayment Rate %
              </div>
              <pre className="p-3 bg-[#0F172A] text-teal-300 rounded-lg font-mono text-[11px] overflow-x-auto">
{`Cumulative Repayment Rate % = 
DIVIDE(
    SUM(fact_loan_performance[total_repaid_amount]),
    SUM(fact_loan_performance[total_scheduled_amount]),
    0
) * 100`}
              </pre>
            </div>

            <div className="p-4 bg-slate-50 border border-slate-200 rounded-xl space-y-2">
              <div className="font-bold text-[#0F172A]">
                DAX Measure 4 — Post-Default Recovery Rate %
              </div>
              <pre className="p-3 bg-[#0F172A] text-teal-300 rounded-lg font-mono text-[11px] overflow-x-auto">
{`Post Default Recovery Rate % = 
DIVIDE(
    SUM(fact_loan_performance[recovery_amount]),
    SUM(fact_loan_performance[eligible_recovery_balance]),
    0
) * 100`}
              </pre>
            </div>
          </div>
        </div>
      )}

      {selectedTab === 'api' && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
          <h2 className="text-base font-bold text-[#0F172A] font-display">
            Live Backend Data Engineering, FastAPI &amp; Power BI Endpoints
          </h2>
          <p className="text-xs text-slate-500">
            Click any endpoint below to execute a live HTTP request against the server and inspect the JSON response schema.
          </p>

          <div className="flex flex-wrap gap-2">
            {[
              { label: 'GET /api/pipeline/status', url: '/api/pipeline/status' },
              { label: 'GET /api/pipeline/history', url: '/api/pipeline/history' },
              {
                label: 'GET /api/data-quality/summary',
                url: '/api/data-quality/summary',
              },
              {
                label: 'GET /api/portfolio/summary',
                url: '/api/portfolio/summary',
              },
              {
                label: 'GET /api/repayments/analytics',
                url: '/api/repayments/analytics',
              },
              {
                label: 'GET /api/powerbi/star-schema-feed',
                url: '/api/powerbi/star-schema-feed',
              },
            ].map((ep) => (
              <button
                key={ep.url}
                onClick={() => handleTestEndpoint(ep.url)}
                className="px-3 py-1.5 text-xs font-mono font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E3A8A] rounded-lg whitespace-nowrap cursor-pointer"
              >
                {ep.label}
              </button>
            ))}
          </div>

          {apiTestOutput && (
            <pre className="p-4 bg-slate-900 text-emerald-300 rounded-xl font-mono text-xs overflow-x-auto max-h-80">
              {apiTestOutput}
            </pre>
          )}
        </div>
      )}
    </div>
  );
};
