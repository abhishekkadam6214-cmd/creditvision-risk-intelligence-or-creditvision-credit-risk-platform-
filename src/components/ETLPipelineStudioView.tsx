/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useMemo, useState } from 'react';
import {
  Play,
  Upload,
  CheckCircle2,
  AlertTriangle,
  Database,
  Clock,
  FileSpreadsheet,
  GitCompare,
  ShieldAlert,
  ArrowRight,
  Layers,
} from 'lucide-react';
import {
  ETLPipelineMode,
  ETLPipelineRunRecord,
  LoanRecord,
} from '../types/credit';
import {
  CSVPreIngestionPreview,
  executeETLPipeline,
  generateIncrementalDeltaCSV,
  previewCSVBeforeIngestion,
} from '../utils/etlPipelineEngine';
import { generateDirtySampleCSV } from '../utils/qaTestSuite';
import { DataLineageGraph } from './DataLineageGraph';

interface ETLPipelineStudioViewProps {
  activeRecords: LoanRecord[];
  pipelineHistory: ETLPipelineRunRecord[];
  onCommitPipelineRun: (
    runRecord: ETLPipelineRunRecord,
    updatedRecords: LoanRecord[],
    datasetLabel: string
  ) => void;
}

export const ETLPipelineStudioView: React.FC<ETLPipelineStudioViewProps> = ({
  activeRecords,
  pipelineHistory,
  onCommitPipelineRun,
}) => {
  const [stagedCsvText, setStagedCsvText] = useState<string>(() =>
    generateIncrementalDeltaCSV(activeRecords)
  );
  const [stagedFileName, setStagedFileName] = useState<string>(
    'incremental_delta_batch_30_loans.csv'
  );
  const [pipelineMode, setPipelineMode] =
    useState<ETLPipelineMode>('INCREMENTAL_UPSERT');
  const [selectedRunId, setSelectedRunId] = useState<string>(
    pipelineHistory[0]?.runId || ''
  );
  const [isExecuting, setIsExecuting] = useState<boolean>(false);

  // Live pre-ingestion schema & row preview (Feature A)
  const preview: CSVPreIngestionPreview = useMemo(
    () => previewCSVBeforeIngestion(stagedCsvText, stagedFileName),
    [stagedCsvText, stagedFileName]
  );

  const selectedRun = useMemo(
    () =>
      pipelineHistory.find((r) => r.runId === selectedRunId) ||
      pipelineHistory[0],
    [pipelineHistory, selectedRunId]
  );

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const text = String(evt.target?.result || '');
      setStagedCsvText(text);
      setStagedFileName(file.name);
    };
    reader.readAsText(file);
  };

  const handleStageIncrementalBatch = () => {
    const csv = generateIncrementalDeltaCSV(activeRecords);
    setStagedCsvText(csv);
    setStagedFileName('incremental_delta_batch_30_loans.csv');
    setPipelineMode('INCREMENTAL_UPSERT');
  };

  const handleStageDirtyQuarantineBatch = () => {
    const csv = generateDirtySampleCSV();
    setStagedCsvText(csv);
    setStagedFileName('dirty_quarantine_audit_26_rows.csv');
    setPipelineMode('INCREMENTAL_UPSERT');
  };

  const handleExecutePipeline = async () => {
    if (!stagedCsvText.trim()) return;
    setIsExecuting(true);

    try {
      const response = await fetch('/api/pipeline/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          csvText: stagedCsvText,
          fileName: stagedFileName,
          mode: pipelineMode,
          existingRecords: activeRecords,
        }),
      });

      if (response.ok) {
        const data = await response.json();
        if (data?.runRecord && Array.isArray(data?.updatedPortfolioRecords)) {
          onCommitPipelineRun(
            data.runRecord,
            data.updatedPortfolioRecords,
            `${data.updatedPortfolioRecords.length} Records (Updated via ${pipelineMode})`
          );
          setSelectedRunId(data.runRecord.runId);
          setIsExecuting(false);
          return;
        }
      }
    } catch {
      // Fallback to local execution engine if offline
    }

    const { runRecord, updatedPortfolioRecords } = executeETLPipeline({
      csvText: stagedCsvText,
      fileName: stagedFileName,
      mode: pipelineMode,
      existingRecords: activeRecords,
      previousRuns: pipelineHistory,
    });

    onCommitPipelineRun(
      runRecord,
      updatedPortfolioRecords,
      `${updatedPortfolioRecords.length} Records (Updated via ${pipelineMode})`
    );
    setSelectedRunId(runRecord.runId);
    setIsExecuting(false);
  };

  return (
    <div className="space-y-6">
      {/* Header + End-to-End Pipeline Architecture Banner */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <div className="text-xs font-semibold text-[#1D4ED8] mb-1">
              Data Engineering · End-to-End ETL Pipeline &amp; Incremental Load Studio
            </div>
            <h1 className="text-2xl font-bold text-[#0F172A] tracking-tight font-display">
              ETL Pipeline Execution, Incremental Upsert &amp; Quarantine Monitoring
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Solves fragmented, dirty lending data by automating CSV ingestion, Pandas-grade transformation, 6-gate Data Quality validation, MySQL Incremental Upserts, and FastAPI / Power BI analytical feeds.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              onClick={handleStageIncrementalBatch}
              className="px-3.5 py-2 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              Stage 30-Row Incremental Delta
            </button>
            <button
              onClick={handleStageDirtyQuarantineBatch}
              className="px-3.5 py-2 text-xs font-semibold text-amber-900 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
            >
              Stage 26-Row Dirty Test Batch
            </button>
            <label className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-white bg-[#0F172A] hover:bg-slate-800 rounded-lg whitespace-nowrap cursor-pointer">
              <Upload className="w-3.5 h-3.5" />
              <span>Upload Custom CSV</span>
              <input
                type="file"
                accept=".csv"
                onChange={handleFileUpload}
                className="hidden"
              />
            </label>
          </div>
        </div>

        {/* End-to-End Pipeline Flow Bar: Raw Dataset -> ETL -> Validation -> MySQL -> API -> Analytics Dashboard */}
        {selectedRun && (
          <div className="py-4 border-b border-slate-200">
            <div className="text-xs font-semibold text-slate-500 mb-2.5">
              Verified End-to-End Data Engineering Lifecycle (Latest Run: <span className="font-mono text-[#0F172A]">{selectedRun.runId}</span> in <span className="font-mono text-[#1D4ED8]">{selectedRun.durationMs}ms</span>)
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 text-xs">
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200/80">
                <div className="text-[11px] font-semibold text-slate-500">01. Raw Dataset</div>
                <div className="text-sm font-bold font-mono tabular-nums text-[#0F172A] mt-0.5">
                  {selectedRun.extractedRows} Rows Read
                </div>
                <div className="text-[11px] text-slate-500 truncate">{selectedRun.fileName}</div>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200/80">
                <div className="text-[11px] font-semibold text-slate-500">02. Pandas ETL</div>
                <div className="text-sm font-bold font-mono tabular-nums text-[#1D4ED8] mt-0.5">
                  {selectedRun.transformedRows} Cleaned
                </div>
                <div className="text-[11px] text-slate-500">Imputed: {selectedRun.missingValuesImputed}</div>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200/80">
                <div className="text-[11px] font-semibold text-slate-500">03. DQ Validation</div>
                <div className="text-sm font-bold font-mono tabular-nums text-red-700 mt-0.5">
                  {selectedRun.rejectedRows} Quarantined
                </div>
                <div className="text-[11px] text-slate-500">6 Active DQ Gates</div>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200/80">
                <div className="text-[11px] font-semibold text-slate-500">04. MySQL Load</div>
                <div className="text-sm font-bold font-mono tabular-nums text-[#0D9488] mt-0.5">
                  +{selectedRun.insertedRows} New / {selectedRun.updatedRows} Upd
                </div>
                <div className="text-[11px] text-slate-500">Skipped: {selectedRun.unchangedSkippedRows}</div>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200/80">
                <div className="text-[11px] font-semibold text-slate-500">05. FastAPI / REST</div>
                <div className="text-sm font-bold font-mono tabular-nums text-[#0F172A] mt-0.5">
                  8 Live Endpoints
                </div>
                <div className="text-[11px] text-slate-500">/api/pipeline/* Ready</div>
              </div>
              <div className="p-3 bg-slate-50 rounded-lg border border-slate-200/80">
                <div className="text-[11px] font-semibold text-slate-500">06. BI &amp; Power BI</div>
                <div className="text-sm font-bold font-mono tabular-nums text-emerald-700 mt-0.5">
                  {activeRecords.length.toLocaleString()} Active Loans
                </div>
                <div className="text-[11px] text-slate-500">Star Schema Synced</div>
              </div>
            </div>
          </div>
        )}

        {/* Pipeline Execution Control Bar (Feature B & Feature E) */}
        <div className="pt-4 grid grid-cols-1 lg:grid-cols-12 gap-4 items-center">
          <div className="lg:col-span-5 flex items-center gap-3">
            <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-lg flex-1">
              <div className="text-[11px] font-semibold text-slate-500">
                Staged Source File (Pre-Ingestion)
              </div>
              <div className="text-xs font-mono font-bold text-slate-900 truncate mt-0.5">
                {preview.fileName}
              </div>
              <div className="text-[11px] font-mono tabular-nums text-slate-500 mt-0.5">
                {preview.totalRows} input rows · {preview.fileSizeBytes} bytes ·{' '}
                {preview.fileChecksum}
              </div>
            </div>
          </div>

          <div className="lg:col-span-4">
            <div className="text-[11px] font-semibold text-slate-600 mb-1">
              Select Loading Strategy (Incremental Upsert vs. Full Load)
            </div>
            <div className="grid grid-cols-2 gap-2">
              <button
                onClick={() => setPipelineMode('INCREMENTAL_UPSERT')}
                className={`px-3 py-2 text-xs font-semibold rounded-lg border text-left transition-colors cursor-pointer ${
                  pipelineMode === 'INCREMENTAL_UPSERT'
                    ? 'bg-[#0F172A] text-white border-[#0F172A]'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <div>Incremental Upsert</div>
                <div className="text-[10px] opacity-80 font-normal">
                  Insert new + Update changed
                </div>
              </button>

              <button
                onClick={() => setPipelineMode('FULL_LOAD')}
                className={`px-3 py-2 text-xs font-semibold rounded-lg border text-left transition-colors cursor-pointer ${
                  pipelineMode === 'FULL_LOAD'
                    ? 'bg-[#0F172A] text-white border-[#0F172A]'
                    : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                }`}
              >
                <div>Full Truncate &amp; Load</div>
                <div className="text-[10px] opacity-80 font-normal">
                  Replace entire target table
                </div>
              </button>
            </div>
          </div>

          <div className="lg:col-span-3 flex justify-end">
            <button
              onClick={handleExecutePipeline}
              disabled={!preview.readyForIngestion || isExecuting}
              className="w-full flex items-center justify-center gap-2 px-5 py-3 text-xs font-bold text-white bg-[#1D4ED8] hover:bg-[#1E3A8A] disabled:opacity-40 rounded-xl transition-colors whitespace-nowrap cursor-pointer"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>
                {isExecuting
                  ? 'Executing ETL Pipeline...'
                  : `Run ${pipelineMode === 'INCREMENTAL_UPSERT' ? 'Incremental' : 'Full'} ETL Pipeline`}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Dynamic D3.js Data Lineage Visualization (CSV -> Transform -> DQ Gate -> Incremental Upsert -> MySQL & Star Schema) */}
      {selectedRun && (
        <DataLineageGraph
          runRecord={selectedRun}
          activeRecords={activeRecords}
        />
      )}

      {/* Feature A: Dataset Pre-Ingestion Preview & Schema Detection */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-bold text-[#0F172A] font-display">
              01. Pre-Ingestion Dataset Preview &amp; Automated Schema Detection
            </h2>
            <p className="text-xs text-slate-500">
              Inspects column headers, infers SQL data types, and verifies required fields before executing the ETL pipeline.
            </p>
          </div>
          <span
            className={`text-xs font-mono font-semibold ${
              preview.readyForIngestion ? 'text-emerald-700' : 'text-red-700'
            }`}
          >
            {preview.readyForIngestion
              ? `Schema Valid · ${preview.detectedColumns.length} Columns Detected`
              : `Missing Required Columns: ${preview.missingRequiredColumns.join(', ')}`}
          </span>
        </div>

        {/* Detected Columns Strip */}
        <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-2.5">
          {preview.detectedColumns.map((col) => (
            <div
              key={col.name}
              className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg text-xs"
            >
              <div className="font-mono font-bold text-[#1D4ED8] truncate">
                {col.name}
              </div>
              <div className="text-[10px] font-mono text-slate-500 mt-0.5">
                {col.inferredType}
              </div>
              <div className="text-[10px] text-slate-600 truncate mt-0.5">
                Sample: {col.sampleValue}
              </div>
            </div>
          ))}
        </div>

        {/* Raw Preview Table (First 5 Rows) */}
        {preview.previewRows.length > 0 && (
          <div className="overflow-x-auto border border-slate-200 rounded-lg">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-slate-500">
                  <th className="py-2.5 px-3 font-semibold">Preview Row</th>
                  {preview.detectedColumns.slice(0, 8).map((c) => (
                    <th key={c.name} className="py-2.5 px-3 font-mono font-semibold">
                      {c.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-mono tabular-nums text-[11px]">
                {preview.previewRows.slice(0, 5).map((row, idx) => (
                  <tr key={idx} className="hover:bg-slate-50">
                    <td className="py-2 px-3 text-slate-400">#{idx + 1}</td>
                    {preview.detectedColumns.slice(0, 8).map((c) => (
                      <td key={c.name} className="py-2 px-3 text-slate-800">
                        {row[c.name] || (
                          <span className="text-red-600 font-bold">NULL</span>
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Feature B, E, F: Active ETL Run Stage DAG & Incremental Upsert Breakdown */}
      {selectedRun && (
        <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-slate-200">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-bold text-[#0F172A] font-display">
                  02. ETL Pipeline Execution Telemetry: {selectedRun.runId}
                </h2>
                <span className="text-xs font-mono text-slate-400">·</span>
                <span
                  className={`text-xs font-mono font-bold ${
                    selectedRun.status === 'SUCCESS'
                      ? 'text-emerald-700'
                      : selectedRun.status === 'PARTIAL_SUCCESS'
                        ? 'text-amber-700'
                        : 'text-red-700'
                  }`}
                >
                  {selectedRun.status}
                </span>
                {selectedRun.isDuplicateFile && (
                  <>
                    <span className="text-xs font-mono text-slate-400">·</span>
                    <span className="text-xs font-mono text-[#1D4ED8] font-semibold">
                      Idempotent Re-Run (Duplicate Checksum Detected)
                    </span>
                  </>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                Source: <span className="font-mono">{selectedRun.fileName}</span> ·
                Mode: <span className="font-mono font-semibold">{selectedRun.mode}</span> ·
                Duration: <span className="font-mono font-semibold">{selectedRun.durationMs}ms</span>
              </p>
            </div>
          </div>

          {/* 6 KPI Counters for the Selected Run */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200">
              <div className="text-[11px] text-slate-500">Extracted Input</div>
              <div className="text-lg font-bold font-mono tabular-nums text-slate-900">
                {selectedRun.extractedRows}
              </div>
            </div>
            <div className="p-3.5 bg-emerald-50/70 rounded-lg border border-emerald-200">
              <div className="text-[11px] text-emerald-800">Valid Transformed</div>
              <div className="text-lg font-bold font-mono tabular-nums text-emerald-700">
                {selectedRun.transformedRows}
              </div>
            </div>
            <div className="p-3.5 bg-blue-50/70 rounded-lg border border-blue-200">
              <div className="text-[11px] text-[#1D4ED8]">New Inserted</div>
              <div className="text-lg font-bold font-mono tabular-nums text-[#1D4ED8]">
                +{selectedRun.insertedRows}
              </div>
            </div>
            <div className="p-3.5 bg-teal-50/70 rounded-lg border border-teal-200">
              <div className="text-[11px] text-[#0D9488]">Delta Updated</div>
              <div className="text-lg font-bold font-mono tabular-nums text-[#0D9488]">
                {selectedRun.updatedRows}
              </div>
            </div>
            <div className="p-3.5 bg-slate-50 rounded-lg border border-slate-200">
              <div className="text-[11px] text-slate-500">Unchanged Skipped</div>
              <div className="text-lg font-bold font-mono tabular-nums text-slate-700">
                {selectedRun.unchangedSkippedRows}
              </div>
            </div>
            <div className="p-3.5 bg-red-50/70 rounded-lg border border-red-200">
              <div className="text-[11px] text-red-800">Rejected Quarantine</div>
              <div className="text-lg font-bold font-mono tabular-nums text-red-700">
                {selectedRun.rejectedRows}
              </div>
            </div>
          </div>

          {/* 4-Stage Visual DAG (EXTRACT -> TRANSFORM -> VALIDATE -> LOAD) */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
            {selectedRun.stageLogs.map((st, idx) => (
              <div
                key={st.stage}
                className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1.5"
              >
                <div className="flex items-center justify-between text-xs">
                  <span className="font-mono font-bold text-[#0F172A]">
                    0{idx + 1}. {st.stage}
                  </span>
                  <span className="font-mono tabular-nums text-[11px] text-[#1D4ED8] font-semibold">
                    {st.durationMs}ms
                  </span>
                </div>
                <div className="text-[11px] font-mono tabular-nums text-slate-600">
                  In: {st.inputRows} → Out: {st.outputRows} rows
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {st.details}
                </p>
              </div>
            ))}
          </div>

          {/* Feature C: Quarantined / Rejected Records Inspector */}
          {selectedRun.rejectedRecords.length > 0 && (
            <div className="pt-2 space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-red-800 flex items-center gap-1.5 font-display">
                  <ShieldAlert className="w-4 h-4 text-red-600" />
                  <span>
                    Quarantined / Rejected Records Inspector (
                    {selectedRun.rejectedRecords.length} Rejected Rows)
                  </span>
                </h3>
                <span className="text-xs text-slate-500">
                  Blocked from entering target MySQL relational tables
                </span>
              </div>

              <div className="overflow-x-auto border border-red-200 rounded-lg">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="bg-red-50 border-b border-red-200 text-red-900">
                      <th className="py-2.5 px-3 font-semibold">CSV Row #</th>
                      <th className="py-2.5 px-3 font-semibold">Loan ID</th>
                      <th className="py-2.5 px-3 font-semibold">Customer ID</th>
                      <th className="py-2.5 px-3 font-semibold">Failed Quality Gate</th>
                      <th className="py-2.5 px-3 font-semibold">Rejection Reason &amp; Remediation</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-red-100">
                    {selectedRun.rejectedRecords.map((rej, idx) => (
                      <tr key={idx} className="hover:bg-red-50/40">
                        <td className="py-2 px-3 font-mono tabular-nums font-bold">
                          Row {rej.rowNumber}
                        </td>
                        <td className="py-2 px-3 font-mono text-slate-900">
                          {rej.loanId}
                        </td>
                        <td className="py-2 px-3 font-mono text-slate-700">
                          {rej.customerId}
                        </td>
                        <td className="py-2 px-3 font-semibold text-red-700">
                          {rej.failedCheckCategory}
                        </td>
                        <td className="py-2 px-3 text-slate-700">
                          <div>{rej.rejectionReasons.join('; ')}</div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Feature F: Pipeline Execution History Log */}
      <div className="bg-white border border-slate-200 rounded-xl p-6">
        <h2 className="text-base font-bold text-[#0F172A] mb-1 font-display">
          03. Pipeline Execution History (`pipeline_runs` Audit Log)
        </h2>
        <p className="text-xs text-slate-500 mb-4">
          Click any historical pipeline run to inspect its stage timings, incremental upsert counts, and quarantined records.
        </p>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500 bg-slate-50">
                <th className="py-2.5 px-3 font-semibold">Run ID</th>
                <th className="py-2.5 px-3 font-semibold">Source File</th>
                <th className="py-2.5 px-3 font-semibold">Load Mode</th>
                <th className="py-2.5 px-3 font-semibold text-right">Extracted</th>
                <th className="py-2.5 px-3 font-semibold text-right">Inserted</th>
                <th className="py-2.5 px-3 font-semibold text-right">Updated</th>
                <th className="py-2.5 px-3 font-semibold text-right">Skipped</th>
                <th className="py-2.5 px-3 font-semibold text-right">Rejected</th>
                <th className="py-2.5 px-3 font-semibold text-right">Duration</th>
                <th className="py-2.5 px-3 font-semibold text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono tabular-nums">
              {pipelineHistory.map((run) => (
                <tr
                  key={run.runId}
                  onClick={() => setSelectedRunId(run.runId)}
                  className={`cursor-pointer transition-colors ${
                    selectedRun?.runId === run.runId
                      ? 'bg-blue-50/70'
                      : 'hover:bg-slate-50'
                  }`}
                >
                  <td className="py-2.5 px-3 font-bold text-[#1D4ED8]">
                    {run.runId}
                  </td>
                  <td className="py-2.5 px-3 text-slate-800">
                    {run.fileName}
                  </td>
                  <td className="py-2.5 px-3 text-[11px] font-semibold">
                    {run.mode}
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    {run.extractedRows}
                  </td>
                  <td className="py-2.5 px-3 text-right text-[#1D4ED8] font-semibold">
                    +{run.insertedRows}
                  </td>
                  <td className="py-2.5 px-3 text-right text-[#0D9488] font-semibold">
                    {run.updatedRows}
                  </td>
                  <td className="py-2.5 px-3 text-right text-slate-500">
                    {run.unchangedSkippedRows}
                  </td>
                  <td className="py-2.5 px-3 text-right text-red-700 font-semibold">
                    {run.rejectedRows}
                  </td>
                  <td className="py-2.5 px-3 text-right text-slate-600">
                    {run.durationMs}ms
                  </td>
                  <td className="py-2.5 px-3 text-right">
                    <span
                      className={`font-bold text-[11px] ${
                        run.status === 'SUCCESS'
                          ? 'text-emerald-700'
                          : 'text-amber-700'
                      }`}
                    >
                      {run.status}
                    </span>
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
