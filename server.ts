/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { GoogleGenAI, Type } from '@google/genai';
import { createServer as createViteServer } from 'vite';
import { generateSyntheticPortfolio } from './src/data/syntheticGenerator';
import {
  buildEvidenceLinkedInsights,
  calculateDelinquencyAnalysis,
  calculateGradeAnalytics,
  calculatePortfolioKPIs,
  calculateRecoveryAnalytics,
  calculateSegmentMetrics,
  evaluateLogisticModelPerformance,
  resolvePortfolioChatQuery,
  runDatasetFieldAudit,
} from './src/utils/analyticsEngine';
import {
  createInitialBaselinePipelineRun,
  executeETLPipeline,
  previewCSVBeforeIngestion,
} from './src/utils/etlPipelineEngine';
import {
  CurrencyCode,
  formatCurrencyCompact,
} from './src/utils/formatters';
import {
  AIInsightsReport,
  ETLPipelineMode,
  ETLPipelineRunRecord,
  LoanRecord,
} from './src/types/credit';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.join(__dirname, '.data');
const DATA_FILE = path.join(DATA_DIR, 'portfolio_state_v3.json');
const PIPELINE_HISTORY_FILE = path.join(DATA_DIR, 'pipeline_history_v1.json');

function ensurePersistedPortfolio(market: 'IN' | 'US' = 'IN'): LoanRecord[] {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (market === 'US') {
    return generateSyntheticPortfolio(500, 20261102, 'US');
  }
  if (fs.existsSync(DATA_FILE)) {
    try {
      const raw = fs.readFileSync(DATA_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      if (
        Array.isArray(parsed) &&
        parsed.length > 0 &&
        parsed[0]?.loan_grade &&
        parsed[0]?.anonymized_borrower_id
      ) {
        return parsed as LoanRecord[];
      }
    } catch {
      // regenerate below
    }
  }
  const initial = generateSyntheticPortfolio(500, 20261102, 'IN');
  fs.writeFileSync(DATA_FILE, JSON.stringify(initial, null, 2), 'utf-8');
  return initial;
}

function savePersistedPortfolio(records: LoanRecord[]) {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(DATA_FILE, JSON.stringify(records, null, 2), 'utf-8');
}

function ensurePipelineHistory(records: LoanRecord[]): ETLPipelineRunRecord[] {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (fs.existsSync(PIPELINE_HISTORY_FILE)) {
    try {
      const raw = fs.readFileSync(PIPELINE_HISTORY_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.length > 0) {
        return parsed as ETLPipelineRunRecord[];
      }
    } catch {
      // regenerate below
    }
  }
  const initialHistory = [createInitialBaselinePipelineRun(records)];
  fs.writeFileSync(
    PIPELINE_HISTORY_FILE,
    JSON.stringify(initialHistory, null, 2),
    'utf-8'
  );
  return initialHistory;
}

function savePipelineHistory(history: ETLPipelineRunRecord[]) {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  fs.writeFileSync(
    PIPELINE_HISTORY_FILE,
    JSON.stringify(history, null, 2),
    'utf-8'
  );
}

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json({ limit: '25mb' }));

  // =========================================================================
  // EXISTING PORTFOLIO & ANALYTICS ENDPOINTS (Preserved)
  // =========================================================================
  app.get('/api/portfolio', (req, res) => {
    const market = req.query.market === 'US' ? 'US' : 'IN';
    const records = ensurePersistedPortfolio(market);
    const kpis = calculatePortfolioKPIs(records);
    const pipelineHistory = ensurePipelineHistory(records);
    res.json({
      source: 'persistent_ledger_store',
      market,
      recordCount: records.length,
      kpis,
      records,
      pipelineHistory,
    });
  });

  app.post('/api/portfolio', (req, res) => {
    const { records } = req.body;
    if (!Array.isArray(records) || records.length === 0) {
      res
        .status(400)
        .json({ error: 'Valid non-empty records array is required.' });
      return;
    }
    savePersistedPortfolio(records);
    const kpis = calculatePortfolioKPIs(records);
    res.json({
      status: 'saved',
      recordCount: records.length,
      kpis,
    });
  });

  app.post('/api/portfolio/reset', (req, res) => {
    const market = req.body?.market === 'US' ? 'US' : 'IN';
    const initial = generateSyntheticPortfolio(500, 20261102, market);
    if (market === 'IN') {
      savePersistedPortfolio(initial);
      savePipelineHistory([createInitialBaselinePipelineRun(initial)]);
    }
    const kpis = calculatePortfolioKPIs(initial);
    res.json({
      status: 'reset_to_synthetic_500',
      market,
      recordCount: initial.length,
      kpis,
      records: initial,
    });
  });

  // =========================================================================
  // FEATURE H: NEW DATA ENGINEERING & ETL REST ENDPOINTS
  // =========================================================================

  // 1. POST /api/ingestion/upload — Pre-ingestion CSV preview & schema detection
  app.post('/api/ingestion/upload', (req, res) => {
    const csvText: string = req.body?.csvText || '';
    const fileName: string = req.body?.fileName || 'uploaded_dataset.csv';
    if (!csvText.trim()) {
      res.status(400).json({ error: 'csvText payload is required.' });
      return;
    }
    const preview = previewCSVBeforeIngestion(csvText, fileName);
    res.json({
      status: preview.readyForIngestion ? 'VALID_SCHEMA' : 'INVALID_SCHEMA',
      ingestionTimestamp: new Date().toISOString(),
      preview,
    });
  });

  // 2. POST /api/pipeline/run — Execute Extract-Transform-Validate-Load (Full or Incremental Upsert)
  app.post('/api/pipeline/run', (req, res) => {
    const csvText: string = req.body?.csvText || '';
    const fileName: string = req.body?.fileName || 'etl_batch.csv';
    const mode: ETLPipelineMode =
      req.body?.mode === 'FULL_LOAD' ? 'FULL_LOAD' : 'INCREMENTAL_UPSERT';

    if (!csvText.trim()) {
      res.status(400).json({ error: 'Non-empty csvText is required to run ETL.' });
      return;
    }

    const existingRecords: LoanRecord[] =
      Array.isArray(req.body?.existingRecords) &&
      req.body.existingRecords.length > 0
        ? req.body.existingRecords
        : ensurePersistedPortfolio('IN');

    const previousRuns = ensurePipelineHistory(existingRecords);

    const { runRecord, updatedPortfolioRecords } = executeETLPipeline({
      csvText,
      fileName,
      mode,
      existingRecords,
      previousRuns,
    });

    savePersistedPortfolio(updatedPortfolioRecords);
    const updatedHistory = [runRecord, ...previousRuns].slice(0, 25);
    savePipelineHistory(updatedHistory);

    res.json({
      status: runRecord.status,
      runRecord,
      updatedPortfolioRecords,
      pipelineHistory: updatedHistory,
    });
  });

  // 3. GET /api/pipeline/history — Retrieve pipeline execution log
  app.get('/api/pipeline/history', (_req, res) => {
    const records = ensurePersistedPortfolio('IN');
    const history = ensurePipelineHistory(records);
    res.json({
      totalRuns: history.length,
      latestRun: history[0] || null,
      history,
    });
  });

  // 4. GET /api/pipeline/status — Retrieve current ETL & relational warehouse health
  app.get('/api/pipeline/status', (_req, res) => {
    const records = ensurePersistedPortfolio('IN');
    const history = ensurePipelineHistory(records);
    const latest = history[0];
    res.json({
      engineStatus: 'ONLINE_HEALTHY',
      activeWarehouseRecords: records.length,
      totalPipelineRuns: history.length,
      lastRunId: latest?.runId,
      lastRunMode: latest?.mode,
      lastRunStatus: latest?.status,
      lastRunDurationMs: latest?.durationMs,
      lastRunTimestamp: latest?.completedAt,
    });
  });

  // 5. GET /api/data-quality/summary — Data quality gate & schema completeness summary
  app.get('/api/data-quality/summary', (_req, res) => {
    const records = ensurePersistedPortfolio('IN');
    const history = ensurePipelineHistory(records);
    const latest = history[0];
    const columnAudit = runDatasetFieldAudit(records, 'INR');
    res.json({
      totalRecordsChecked: records.length,
      activeValidRecords: records.length,
      latestBatchRejectedCount: latest?.rejectedRows || 0,
      latestBatchDuplicateCount: latest?.duplicateKeysRemoved || 0,
      latestBatchMissingImputed: latest?.missingValuesImputed || 0,
      validationStatus: 'PASSED',
      qualityChecks: latest?.qualityChecks || [],
      columnAudit,
    });
  });

  // 6. GET /api/portfolio/summary — Analytical summary across KPIs, Grades, and Segments
  app.get('/api/portfolio/summary', (req, res) => {
    const market = req.query.market === 'US' ? 'US' : 'IN';
    const records = ensurePersistedPortfolio(market);
    const kpis = calculatePortfolioKPIs(records);
    const grades = calculateGradeAnalytics(records);
    const segments = calculateSegmentMetrics(records);
    res.json({
      market,
      recordCount: records.length,
      kpis,
      grades,
      segments,
    });
  });

  // 7. GET /api/repayments/analytics — Repayment trends, DPD aging, and Post-Default Recovery
  app.get('/api/repayments/analytics', (req, res) => {
    const market = req.query.market === 'US' ? 'US' : 'IN';
    const records = ensurePersistedPortfolio(market);
    const kpis = calculatePortfolioKPIs(records);
    const { dpdBuckets, loanTypeBreakdown } =
      calculateDelinquencyAnalysis(records);
    const recovery = calculateRecoveryAnalytics(records);
    res.json({
      market,
      overallRepaymentRate: kpis.overallRepaymentRate,
      monthlyTrends: kpis.monthlyTrends,
      dpdBuckets,
      loanTypeBreakdown,
      recovery,
    });
  });

  // 8. GET /api/powerbi/star-schema-feed — Power BI Star-Schema Mart Feed (fact_loan_performance + dimensions)
  app.get('/api/powerbi/star-schema-feed', (req, res) => {
    const market = req.query.market === 'US' ? 'US' : 'IN';
    const records = ensurePersistedPortfolio(market);
    const history = ensurePipelineHistory(records);
    const latestRunId = history[0]?.runId || 'RUN-BASELINE-500';

    const dimLoanGrade = [
      { grade_key: 1, loan_grade: 'A', risk_pricing_tier: 'Prime Institutional', basel_risk_weight_pct: 20.0 },
      { grade_key: 2, loan_grade: 'B', risk_pricing_tier: 'Strong Near-Prime', basel_risk_weight_pct: 35.0 },
      { grade_key: 3, loan_grade: 'C', risk_pricing_tier: 'Standard Commercial', basel_risk_weight_pct: 50.0 },
      { grade_key: 4, loan_grade: 'D', risk_pricing_tier: 'Moderate Watch', basel_risk_weight_pct: 75.0 },
      { grade_key: 5, loan_grade: 'E', risk_pricing_tier: 'Elevated Risk', basel_risk_weight_pct: 100.0 },
      { grade_key: 6, loan_grade: 'F', risk_pricing_tier: 'High Risk Subprime', basel_risk_weight_pct: 150.0 },
      { grade_key: 7, loan_grade: 'G', risk_pricing_tier: 'Distressed / Default', basel_risk_weight_pct: 250.0 },
    ];

    const gradeKeyMap: Record<string, number> = { A: 1, B: 2, C: 3, D: 4, E: 5, F: 6, G: 7 };

    const dimCustomer = records.slice(0, 25).map((r, idx) => ({
      customer_key: idx + 1,
      customer_id: r.customer_id,
      customer_segment: r.customer_segment,
      credit_score: r.credit_score,
      debt_to_income: r.debt_to_income,
      home_ownership: r.home_ownership,
      region: r.region,
    }));

    const factLoanPerformance = records.slice(0, 25).map((r, idx) => ({
      loan_fact_sk: idx + 1,
      loan_id: r.loan_id,
      customer_key: idx + 1,
      grade_key: gradeKeyMap[r.loan_grade] || 3,
      origination_date_key: Number(r.origination_date.replace(/-/g, '')),
      loan_purpose: r.loan_type,
      principal_amount: r.principal_amount,
      outstanding_balance: r.outstanding_balance,
      overdue_amount: r.overdue_amount,
      total_scheduled_amount: r.total_scheduled_to_date,
      total_repaid_amount: r.total_repaid_amount,
      eligible_recovery_balance: r.eligible_recovery_balance,
      recovery_amount: r.recovery_amount,
      days_past_due: r.days_past_due,
      default_indicator: r.default_indicator,
      rule_risk_score: r.rule_risk_score,
      ml_default_probability: r.ml_default_probability,
      expected_loss: r.expected_loss,
      etl_run_id: latestRunId,
    }));

    res.json({
      schemaModel: 'Kimball Star Schema (Power BI DirectQuery / Web Feed)',
      totalFactRows: records.length,
      latestEtlRunId: latestRunId,
      tables: {
        dim_loan_grade: dimLoanGrade,
        dim_customer_sample: dimCustomer,
        fact_loan_performance_sample: factLoanPerformance,
      },
    });
  });

  // =========================================================================
  // AI CREDIT ANALYTICS ASSISTANT ENDPOINTS
  // =========================================================================
  app.post('/api/insights', async (req, res) => {
    const records: LoanRecord[] =
      Array.isArray(req.body?.records) && req.body.records.length > 0
        ? req.body.records
        : ensurePersistedPortfolio('IN');
    const currency: CurrencyCode = req.body?.currency === 'USD' ? 'USD' : 'INR';

    const kpis = calculatePortfolioKPIs(records);
    const segments = calculateSegmentMetrics(records);
    const grades = calculateGradeAnalytics(records);
    const recovery = calculateRecoveryAnalytics(records);
    const { divergenceCount } = evaluateLogisticModelPerformance(records);
    const fallbackReport = buildEvidenceLinkedInsights(records, currency);

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY' || apiKey.trim() === '') {
      res.json({
        report: fallbackReport,
        usedGeminiApi: false,
        notice:
          'Generated using deterministic quantitative engine (configure GEMINI_API_KEY in Secrets for live Gemini narrative synthesis).',
      });
      return;
    }

    try {
      const ai = new GoogleGenAI({ apiKey });
      const topSeg = [...segments].sort(
        (a, b) => b.overdueBalance - a.overdueBalance
      )[0];
      const worstGrade = [...grades].sort(
        (a, b) => b.defaultRate - a.defaultRate
      )[0];

      const prompt = `You are a Principal Banking Credit Risk Strategist for CREDITVISION — Credit Risk & Loan Portfolio Intelligence Platform.
Analyze the following calculated loan portfolio metrics (${currency}) and return a structured JSON executive report.
IMPORTANT: Distinguish correlation from causation, never claim automated borrower rejection decisions, and cite exact figures.

CALCULATED PORTFOLIO METRICS:
- Total Loans: ${kpis.totalLoans} (${kpis.activeLoans} active)
- Total Principal: ${formatCurrencyCompact(kpis.totalPrincipalAmount, currency)}
- Total Active Exposure: ${formatCurrencyCompact(kpis.totalOutstandingBalance, currency)}
- Cumulative Repayment Rate: ${kpis.overallRepaymentRate}%
- Defaulted Loans (90+ DPD): ${kpis.defaultedLoanCount} (${kpis.defaultRateByCount}% default rate)
- Delinquent Accounts (30+ DPD): ${kpis.delinquentAccountCount} (${kpis.delinquencyRateByCount}%, PAR30: ${kpis.par30Rate}%)
- Post-Default Recovery Rate: ${recovery.overallRecoveryRate}% (${formatCurrencyCompact(recovery.totalRecoveredAmount, currency)} recovered)
- Highest Overdue Segment: ${topSeg.segment} (${formatCurrencyCompact(topSeg.overdueBalance, currency)} overdue, ${topSeg.defaultRate}% default rate)
- Highest Default Grade: Grade ${worstGrade.grade} (${worstGrade.defaultRate}% default rate, avg interest rate ${worstGrade.avgInterestRate}%)
- Logistic PD Early-Warning Divergence Loans: ${divergenceCount} accounts.`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.8-flash',
        contents: prompt,
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              executiveSummary: { type: Type.STRING },
              insights: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    id: { type: Type.STRING },
                    category: { type: Type.STRING },
                    severity: { type: Type.STRING },
                    headline: { type: Type.STRING },
                    observation: { type: Type.STRING },
                    businessImplication: { type: Type.STRING },
                    recommendedAction: { type: Type.STRING },
                  },
                  required: [
                    'id',
                    'category',
                    'severity',
                    'headline',
                    'observation',
                    'businessImplication',
                    'recommendedAction',
                  ],
                },
              },
            },
            required: ['executiveSummary', 'insights'],
          },
        },
      });

      const parsed = JSON.parse(response.text || '{}');
      if (
        parsed.executiveSummary &&
        Array.isArray(parsed.insights) &&
        parsed.insights.length > 0
      ) {
        const mergedReport: AIInsightsReport = {
          generatedAt: new Date().toISOString(),
          modelSource: 'Gemini 3.8 Flash + CREDITVISION Quantitative Engine',
          executiveSummary: parsed.executiveSummary,
          insights: fallbackReport.insights.map((baseItem, idx) => {
            const genItem = parsed.insights[idx];
            if (!genItem) return baseItem;
            return {
              ...baseItem,
              headline: genItem.headline || baseItem.headline,
              observation: genItem.observation || baseItem.observation,
              businessImplication:
                genItem.businessImplication || baseItem.businessImplication,
              recommendedAction:
                genItem.recommendedAction || baseItem.recommendedAction,
            };
          }),
        };

        res.json({
          report: mergedReport,
          usedGeminiApi: true,
        });
        return;
      }
    } catch (err) {
      console.warn(
        'Gemini API fallback triggered, serving deterministic report:',
        err
      );
    }

    res.json({
      report: fallbackReport,
      usedGeminiApi: false,
    });
  });

  app.post('/api/chat', async (req, res) => {
    const query: string = req.body?.query || 'Summarize portfolio health';
    const currency: CurrencyCode = req.body?.currency === 'USD' ? 'USD' : 'INR';
    const records: LoanRecord[] =
      Array.isArray(req.body?.records) && req.body.records.length > 0
        ? req.body.records
        : ensurePersistedPortfolio('IN');

    const localResolution = resolvePortfolioChatQuery(query, records, currency);
    const kpis = calculatePortfolioKPIs(records);
    const grades = calculateGradeAnalytics(records);
    const recovery = calculateRecoveryAnalytics(records);
    const segments = calculateSegmentMetrics(records);

    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey || apiKey === 'MY_GEMINI_API_KEY' || apiKey.trim() === '') {
      res.json({
        answer: localResolution.answer,
        citedMetrics: localResolution.citedMetrics,
        suggestedAction: localResolution.suggestedAction,
        modelSource: 'CREDITVISION Quantitative Engine',
      });
      return;
    }

    try {
      const ai = new GoogleGenAI({ apiKey });
      const gradeSummary = grades
        .map(
          (g) =>
            `Grade ${g.grade}: ${g.loanCount} loans, Default=${g.defaultRate}%, Rate=${g.avgInterestRate}%`
        )
        .join(' | ');
      const segSummary = segments
        .map(
          (s) =>
            `${s.segment}: ${s.loanCount} loans, Default=${s.defaultRate}%, Delinquency=${s.delinquencyRate}%`
        )
        .join(' | ');

      const prompt = `You are the CREDITVISION AI Credit Analytics Assistant for an institutional lending platform.
Answer the analyst's question concisely (2-4 sentences) using ONLY the verified portfolio data below.
Rules:
1. Cite exact figures (${currency}).
2. Distinguish statistical correlation from causation.
3. Never make automated borrower approval or rejection decisions.

PORTFOLIO SNAPSHOT:
- Total Loans: ${kpis.totalLoans} (${kpis.activeLoans} active)
- Total Principal: ${formatCurrencyCompact(kpis.totalPrincipalAmount, currency)}
- Active Exposure: ${formatCurrencyCompact(kpis.totalOutstandingBalance, currency)}
- Default Rate: ${kpis.defaultRateByCount}% (${kpis.defaultedLoanCount} defaulted loans)
- Delinquency Rate (30+ DPD): ${kpis.delinquencyRateByCount}% (PAR30: ${kpis.par30Rate}%)
- Cumulative Repayment Rate: ${kpis.overallRepaymentRate}%
- Post-Default Recovery Rate: ${recovery.overallRecoveryRate}% (${formatCurrencyCompact(recovery.totalRecoveredAmount, currency)} recovered of ${formatCurrencyCompact(recovery.totalEligibleExposure, currency)} eligible)
- Grades A-G: ${gradeSummary}
- Segments: ${segSummary}

USER QUESTION: "${query}"`;

      const response = await ai.models.generateContent({
        model: 'gemini-3.8-flash',
        contents: prompt,
      });

      const text = response.text?.trim();
      if (text) {
        res.json({
          answer: text,
          citedMetrics: localResolution.citedMetrics,
          suggestedAction: localResolution.suggestedAction,
          modelSource: 'Gemini 3.8 Flash Credit Assistant',
        });
        return;
      }
    } catch (err) {
      console.warn('Gemini Chat fallback triggered:', err);
    }

    res.json({
      answer: localResolution.answer,
      citedMetrics: localResolution.citedMetrics,
      suggestedAction: localResolution.suggestedAction,
      modelSource: 'CREDITVISION Quantitative Engine',
    });
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CREDITVISION Server running on http://localhost:${PORT}`);
  });
}

startServer();
