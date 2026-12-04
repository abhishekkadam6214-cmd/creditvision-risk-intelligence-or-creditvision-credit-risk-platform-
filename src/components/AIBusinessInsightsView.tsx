/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  Sparkles,
  CheckCircle2,
  Download,
  ArrowUpRight,
  ShieldAlert,
  Send,
  Bot,
} from 'lucide-react';
import {
  ActiveModuleId,
  AIInsightItem,
  AIInsightsReport,
  LoanRecord,
  PortfolioFilterState,
} from '../types/credit';
import { resolvePortfolioChatQuery } from '../utils/analyticsEngine';
import { CurrencyCode } from '../utils/formatters';

interface AIBusinessInsightsViewProps {
  report: AIInsightsReport;
  records?: LoanRecord[];
  currency?: CurrencyCode;
  isGenerating: boolean;
  generationNotice: string | null;
  onGenerateGeminiReport: () => void;
  onUpdateInsight: (id: string, patch: Partial<AIInsightItem>) => void;
  onApproveAll: () => void;
  onNavigateWithFilter: (
    module: ActiveModuleId,
    filterPatch?: Partial<PortfolioFilterState>
  ) => void;
}

export const AIBusinessInsightsView: React.FC<AIBusinessInsightsViewProps> = ({
  report,
  records = [],
  currency = 'INR',
  isGenerating,
  generationNotice,
  onGenerateGeminiReport,
  onUpdateInsight,
  onApproveAll,
  onNavigateWithFilter,
}) => {
  const [questionInput, setQuestionInput] = useState<string>('');
  const [qaHistory, setQaHistory] = useState<
    {
      q: string;
      a: string;
      metrics: { label: string; value: string }[];
      source: string;
    }[]
  >([]);
  const [isAsking, setIsAsking] = useState<boolean>(false);

  const handleAskQuestion = async (promptText?: string) => {
    const q = (promptText ?? questionInput).trim();
    if (!q) return;
    setQuestionInput('');
    setIsAsking(true);

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: q, records, currency }),
      });
      const data = await res.json();
      setQaHistory((prev) => [
        {
          q,
          a: data.answer,
          metrics: data.citedMetrics || [],
          source: data.modelSource || 'CREDITVISION Quantitative Engine',
        },
        ...prev,
      ]);
    } catch {
      const local = resolvePortfolioChatQuery(q, records, currency);
      setQaHistory((prev) => [
        {
          q,
          a: local.answer,
          metrics: local.citedMetrics,
          source: 'CREDITVISION Quantitative Engine',
        },
        ...prev,
      ]);
    } finally {
      setIsAsking(false);
    }
  };

  const approvedCount = report.insights.filter(
    (i) => i.reviewStatus === 'Approved'
  ).length;

  const handleExportMarkdownReport = () => {
    const md = `# CREDITVISION — Executive Credit Risk & Portfolio Intelligence Report
Generated: ${report.generatedAt}
Model Source: ${report.modelSource}

## Methodological & Governance Disclaimer
- All insights are grounded in calculated dataset metrics.
- Observed relationships represent statistical correlations, not causal proof.
- This AI assistant does not automatically approve or reject individual borrowers.

## Executive Summary
${report.executiveSummary}

## Evidence-Linked Findings
${report.insights
  .map(
    (ins) => `### [${ins.severity}] ${ins.headline} (${ins.reviewStatus})
- **Observation**: ${ins.observation}
- **Business Implication**: ${ins.businessImplication}
- **Recommended Action**: ${ins.recommendedAction}
- **Supporting Metrics**: ${ins.supportingMetrics.map((m) => `${m.label}: ${m.value}`).join(' | ')}
- **Analyst Notes**: ${ins.analystNotes}`
  )
  .join('\n\n')}
`;
    const blob = new Blob([md], { type: 'text/markdown;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `CREDITVISION_AI_Executive_Report_${new Date().toISOString().slice(0, 10)}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Page 12 Header: AI Credit Analytics Assistant */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-200">
          <div>
            <div className="text-[11px] font-semibold uppercase tracking-wider text-[#1D4ED8] mb-1">
              ADMINISTRATION & AI · PAGE 12 AI CREDIT ANALYTICS ASSISTANT
            </div>
            <h1 className="text-2xl font-bold text-[#0F172A] tracking-tight">
              AI Credit Analytics Assistant & Evidence-Linked Report Studio
            </h1>
            <p className="text-sm text-slate-600 mt-0.5">
              Ask natural-language questions about the portfolio, summarize borrower segment differences, explain default patterns, and draft human-reviewed credit reports.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              onClick={onGenerateGeminiReport}
              disabled={isGenerating}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E3A8A] rounded-lg transition-colors cursor-pointer disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>
                {isGenerating
                  ? 'Synthesizing via Server-Side Gemini...'
                  : 'Refresh AI Portfolio Summary'}
              </span>
            </button>

            <button
              onClick={onApproveAll}
              className="px-3.5 py-2 text-xs font-semibold text-emerald-800 bg-emerald-50 hover:bg-emerald-100 rounded-lg transition-colors cursor-pointer"
            >
              Approve All ({approvedCount}/{report.insights.length})
            </button>

            <button
              onClick={handleExportMarkdownReport}
              className="flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Report (.MD)</span>
            </button>
          </div>
        </div>

        {/* Mandatory Section 17 Governance & Limitations Banner */}
        <div className="mt-4 p-3.5 bg-slate-50 border border-slate-200 rounded-lg flex items-start gap-2.5 text-xs text-slate-700">
          <ShieldAlert className="w-4 h-4 text-[#1D4ED8] shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold text-slate-900">
              AI Governance & Limitations Disclosure:
            </span>{' '}
            All responses are grounded in retrieved portfolio aggregates ({records.length} anonymized records). Observed relationships reflect statistical correlation rather than causal proof. This assistant is strictly for portfolio decision-support and is never used to automatically approve or reject individual borrowers.
          </div>
        </div>
      </div>

      {/* Interactive Portfolio Q&A Workspace (Section 17 A-E) */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-base font-bold text-[#0F172A] flex items-center gap-2">
              <Bot className="w-4 h-4 text-[#1D4ED8]" />
              <span>Ask Questions About the Lending Portfolio</span>
            </h2>
            <p className="text-xs text-slate-500">
              Select a quick analytical prompt or type any question about loan grades, segments, defaults, or recovery rates.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {[
            'Compare default rates across Loan Grades A through G',
            'Summarize borrower segment differences and DTI patterns',
            'What is our post-default recovery rate and recovered amount?',
            'Explain observed default and 30+ DPD delinquency patterns',
            'Simulate +125 bps rate hike impact on PAR30 and Expected Loss',
          ].map((prompt) => (
            <button
              key={prompt}
              onClick={() => handleAskQuestion(prompt)}
              className="px-3 py-1.5 text-xs font-medium bg-slate-100 hover:bg-blue-50 hover:text-[#1D4ED8] text-slate-700 rounded-lg transition-colors cursor-pointer"
            >
              {prompt}
            </button>
          ))}
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            handleAskQuestion();
          }}
          className="flex gap-2"
        >
          <input
            type="text"
            value={questionInput}
            onChange={(e) => setQuestionInput(e.target.value)}
            placeholder="Ask e.g. 'Which loan grade has the highest default rate?' or 'Summarize recovery performance'..."
            className="flex-1 px-3.5 py-2 text-xs bg-slate-50 border border-slate-300 rounded-lg focus:outline-none focus:border-[#1D4ED8]"
          />
          <button
            type="submit"
            disabled={isAsking}
            className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#0F172A] hover:bg-[#1D4ED8] rounded-lg transition-colors cursor-pointer"
          >
            <Send className="w-3.5 h-3.5" />
            <span>{isAsking ? 'Analyzing...' : 'Ask Assistant'}</span>
          </button>
        </form>

        {qaHistory.length > 0 && (
          <div className="space-y-3 pt-2">
            {qaHistory.map((item, idx) => (
              <div
                key={idx}
                className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-[#1D4ED8]">Q: {item.q}</span>
                  <span className="font-mono text-[11px] text-slate-500">
                    {item.source}
                  </span>
                </div>
                <p className="text-slate-800 leading-relaxed">{item.a}</p>
                {item.metrics.length > 0 && (
                  <div className="flex flex-wrap gap-2 pt-1">
                    {item.metrics.map((m, i) => (
                      <div
                        key={i}
                        className="px-2.5 py-1 bg-white border border-slate-200 rounded font-mono text-[11px]"
                      >
                        <span className="text-slate-500">{m.label}: </span>
                        <strong className="text-slate-900">{m.value}</strong>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Executive Summary & Evidence-Linked Insights Cards */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-[#0F172A]">
            Drafted Portfolio Analytics Summary
          </h2>
          <span className="text-xs font-mono text-slate-500">
            {report.modelSource}
          </span>
        </div>
        {generationNotice && (
          <div className="p-2.5 bg-blue-50 border border-blue-200 rounded text-xs text-[#1D4ED8]">
            {generationNotice}
          </div>
        )}
        <p className="text-sm text-slate-700 leading-relaxed">
          {report.executiveSummary}
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {report.insights.map((ins) => (
          <div
            key={ins.id}
            className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs flex flex-col justify-between space-y-4"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-mono font-bold text-[#1D4ED8]">
                  {ins.id} · {ins.category}
                </span>
                <select
                  value={ins.reviewStatus}
                  onChange={(e) =>
                    onUpdateInsight(ins.id, {
                      reviewStatus: e.target
                        .value as AIInsightItem['reviewStatus'],
                    })
                  }
                  className="px-2.5 py-1 text-xs font-semibold rounded border border-slate-300 bg-slate-50"
                >
                  <option value="Pending Review">Pending Review</option>
                  <option value="Approved">Approved</option>
                  <option value="Flagged for Audit">Flagged for Audit</option>
                </select>
              </div>

              <h3 className="text-base font-bold text-[#0F172A]">
                {ins.headline}
              </h3>

              <div className="space-y-2 text-xs text-slate-600">
                <p>
                  <strong className="text-slate-900">Observed Pattern:</strong>{' '}
                  {ins.observation}
                </p>
                <p>
                  <strong className="text-slate-900">
                    Portfolio Implication:
                  </strong>{' '}
                  {ins.businessImplication}
                </p>
                <p>
                  <strong className="text-slate-900">
                    Recommended Investigation:
                  </strong>{' '}
                  {ins.recommendedAction}
                </p>
              </div>

              <div className="grid grid-cols-3 gap-2 pt-2">
                {ins.supportingMetrics.map((m, idx) => (
                  <div
                    key={idx}
                    className="p-2.5 bg-slate-50 rounded-lg border border-slate-200"
                  >
                    <div className="text-[10px] text-slate-500">{m.label}</div>
                    <div className="text-xs font-bold font-mono text-slate-900 mt-0.5">
                      {m.value}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
              <span className="text-[11px] text-slate-500">
                Linked to underlying dataset subset
              </span>
              <button
                onClick={() =>
                  onNavigateWithFilter('portfolio', ins.linkedFilter)
                }
                className="flex items-center gap-1 text-xs font-semibold text-[#1D4ED8] hover:underline cursor-pointer"
              >
                <span>Inspect Supporting Loans</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
