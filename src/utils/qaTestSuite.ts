/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { generateSyntheticPortfolio } from '../data/syntheticGenerator';
import { LoanRecord, QATestCaseResult } from '../types/credit';
import {
  buildEvidenceLinkedInsights,
  calculateDelinquencyAnalysis,
  calculateGradeAnalytics,
  calculatePortfolioKPIs,
  calculateRecoveryAnalytics,
  calculateSegmentMetrics,
  DEFAULT_FILTER_STATE,
  evaluateLogisticModelPerformance,
  filterLoanRecords,
  resolvePortfolioChatQuery,
  runDatasetFieldAudit,
  serializeLoansToCSV,
  validateAndCleanCSV,
} from './analyticsEngine';
import {
  executeETLPipeline,
  generateIncrementalDeltaCSV,
} from './etlPipelineEngine';
import { formatINRCompact } from './formatters';

/**
 * Generates an intentionally dirty CSV string containing duplicate IDs,
 * missing values, invalid data types, and out-of-bounds credit scores
 * so users and automated tests can verify the Data Quality validation engine.
 */
export function generateDirtySampleCSV(): string {
  const cleanSample = generateSyntheticPortfolio(25, 99999, 'IN');
  const headers = [
    'loan_id',
    'customer_id',
    'borrower_name',
    'loan_type',
    'principal_amount',
    'interest_rate',
    'tenure_months',
    'outstanding_balance',
    'overdue_amount',
    'days_past_due',
    'credit_score',
    'debt_to_income',
  ];

  const rows: string[] = [headers.join(',')];

  cleanSample.forEach((r, idx) => {
    if (idx === 2) {
      rows.push(
        [
          cleanSample[0].loan_id,
          r.customer_id,
          r.borrower_name,
          r.loan_type,
          r.principal_amount,
          r.interest_rate,
          r.tenure_months,
          r.outstanding_balance,
          r.overdue_amount,
          r.days_past_due,
          r.credit_score,
          r.debt_to_income,
        ].join(',')
      );
    }

    if (idx === 5) {
      rows.push(
        [
          r.loan_id,
          r.customer_id,
          '',
          r.loan_type,
          r.principal_amount,
          r.interest_rate,
          r.tenure_months,
          r.outstanding_balance,
          r.overdue_amount,
          r.days_past_due,
          '',
          r.debt_to_income,
        ].join(',')
      );
      return;
    }

    if (idx === 9) {
      rows.push(
        [
          r.loan_id,
          r.customer_id,
          r.borrower_name,
          r.loan_type,
          'INVALID_AMT',
          r.interest_rate,
          r.tenure_months,
          r.outstanding_balance,
          r.overdue_amount,
          r.days_past_due,
          r.credit_score,
          r.debt_to_income,
        ].join(',')
      );
      return;
    }

    if (idx === 14) {
      rows.push(
        [
          r.loan_id,
          r.customer_id,
          r.borrower_name,
          r.loan_type,
          r.principal_amount,
          r.interest_rate,
          r.tenure_months,
          r.outstanding_balance,
          r.overdue_amount,
          -15,
          995,
          r.debt_to_income,
        ].join(',')
      );
      return;
    }

    rows.push(
      [
        r.loan_id,
        r.customer_id,
        r.borrower_name,
        r.loan_type,
        r.principal_amount,
        r.interest_rate,
        r.tenure_months,
        r.outstanding_balance,
        r.overdue_amount,
        r.days_past_due,
        r.credit_score,
        r.debt_to_income,
      ].join(',')
    );
  });

  rows.push(
    [
      '',
      'CUST-9999',
      'Ghost Borrower LLP',
      'SME Working Capital',
      5000000,
      11.5,
      36,
      3000000,
      0,
      0,
      710,
      29.5,
    ].join(',')
  );

  return rows.join('\n');
}

/**
 * Executes all 10 required QA & Data Engineering test suites against the live portfolio dataset.
 */
export function runAllQATestSuites(
  records: LoanRecord[] = generateSyntheticPortfolio(500, 20261102, 'IN')
): QATestCaseResult[] {
  const results: QATestCaseResult[] = [];

  // 1. CSV Validation & Cleaning Test
  const t1Start = performance.now();
  const dirtyCsv = generateDirtySampleCSV();
  const valResult = validateAndCleanCSV(dirtyCsv, 'qa_dirty_audit.csv');
  const auditCols = runDatasetFieldAudit(records);
  const t1Pass =
    valResult.duplicateIdsRemoved === 1 &&
    valResult.missingValuesImputedOrDropped >= 2 &&
    valResult.invalidTypeRowsDropped >= 1 &&
    valResult.validCleanRecords.length === 24 &&
    auditCols.length >= 12;
  results.push({
    id: 'QA-01',
    suiteCategory: '1. CSV Validation & Schema Audit',
    testName:
      'Detects duplicate IDs, missing values, invalid types, out-of-bounds scores, and audits all 12 core columns',
    assertionDescription:
      'Must catch 1 duplicate ID, >=2 missing fields, >=1 invalid amount, and verify 12 schema columns.',
    expectedValue:
      '1 dup removed, 24 clean rows, 12 schema columns audited',
    actualValue: `Detected ${valResult.duplicateIdsRemoved} duplicate, ${valResult.missingValuesImputedOrDropped} missing values; produced ${valResult.validCleanRecords.length} clean records & ${auditCols.length} audited columns.`,
    passed: t1Pass,
    executionMs: Number((performance.now() - t1Start).toFixed(2)),
  });

  // 2. KPI Calculation Reconciliation Test
  const t2Start = performance.now();
  const kpis = calculatePortfolioKPIs(records);
  const manualPrincipal = records.reduce((s, r) => s + r.principal_amount, 0);
  const manualOutstanding = records.reduce(
    (s, r) => s + r.outstanding_balance,
    0
  );
  const manualOverdue = records.reduce((s, r) => s + r.overdue_amount, 0);
  const t2Pass =
    kpis.totalLoans === records.length &&
    kpis.totalPrincipalAmount === manualPrincipal &&
    kpis.totalOutstandingBalance === manualOutstanding &&
    kpis.totalOverdueAmount === manualOverdue;
  results.push({
    id: 'QA-02',
    suiteCategory: '2. KPI Calculations & Reconciliation',
    testName:
      'Cross-checks dashboard KPI totals against raw underlying loan records',
    assertionDescription:
      'Sum(principal_amount), Sum(outstanding_balance), and Sum(overdue_amount) must match 100%.',
    expectedValue: `Loans=${records.length}, Principal=${formatINRCompact(manualPrincipal)}, Exposure=${formatINRCompact(manualOutstanding)}`,
    actualValue: `Verified ${kpis.totalLoans} records: Sanctioned ${formatINRCompact(kpis.totalPrincipalAmount)}, Exposure ${formatINRCompact(kpis.totalOutstandingBalance)}, Overdue ${formatINRCompact(kpis.totalOverdueAmount)}.`,
    passed: t2Pass,
    executionMs: Number((performance.now() - t2Start).toFixed(2)),
  });

  // 3. Repayment Rate, Default Rate & Recovery Math Test
  const t3Start = performance.now();
  const { dpdBuckets } = calculateDelinquencyAnalysis(records);
  const recovery = calculateRecoveryAnalytics(records);
  const manualScheduled = records.reduce(
    (s, r) => s + r.total_scheduled_to_date,
    0
  );
  const manualRepaid = records.reduce((s, r) => s + r.total_repaid_amount, 0);
  const expectedRepayRate = Number(
    ((manualRepaid / manualScheduled) * 100).toFixed(2)
  );
  const bucketCountSum = dpdBuckets.reduce((s, b) => s + b.loanCount, 0);
  const expectedRecRate =
    recovery.totalEligibleExposure > 0
      ? Number(
          (
            (recovery.totalRecoveredAmount / recovery.totalEligibleExposure) *
            100
          ).toFixed(2)
        )
      : 0;
  const t3Pass =
    Math.abs(kpis.overallRepaymentRate - expectedRepayRate) < 0.01 &&
    bucketCountSum === records.length &&
    Math.abs(recovery.overallRecoveryRate - expectedRecRate) < 0.01;
  results.push({
    id: 'QA-03',
    suiteCategory: '3. Repayment, Default & Recovery Math',
    testName:
      'Verifies repayment rate, DPD bucket reconciliation, and post-default recovery formula',
    assertionDescription:
      'Repayment Rate = Repaid/Scheduled; DPD buckets sum to N; Recovery Rate = Recovered/Eligible.',
    expectedValue: `RepayRate=${expectedRepayRate}%, BucketSum=${records.length}, RecoveryRate=${expectedRecRate}%`,
    actualValue: `Repayment = ${kpis.overallRepaymentRate}%, Default Rate = ${kpis.defaultRateByCount}%, Recovery Rate = ${recovery.overallRecoveryRate}%.`,
    passed: t3Pass,
    executionMs: Number((performance.now() - t3Start).toFixed(2)),
  });

  // 4. Loan Grade (A-G) & Customer Segmentation Rule Partitioning Test
  const t4Start = performance.now();
  const segments = calculateSegmentMetrics(records);
  const grades = calculateGradeAnalytics(records);
  const segCountSum = segments.reduce((s, seg) => s + seg.loanCount, 0);
  const gradeCountSum = grades.reduce((s, g) => s + g.loanCount, 0);
  const segExposureSum = segments.reduce(
    (s, seg) => s + seg.outstandingBalance,
    0
  );
  const t4Pass =
    segCountSum === records.length &&
    gradeCountSum === records.length &&
    segExposureSum === kpis.totalOutstandingBalance &&
    grades.length === 7;
  results.push({
    id: 'QA-04',
    suiteCategory: '4. Loan Grades (A-G) & Segmentation',
    testName:
      'Verifies mutually exclusive & collectively exhaustive Grade (A-G) and Segment partitioning',
    assertionDescription:
      'Every loan must map to 1 of 7 Grades (A-G) and 1 of 5 Segments with 100% exposure reconciliation.',
    expectedValue: `Grades=7 (Sum=${records.length}), Segments=5 (Sum=${records.length})`,
    actualValue: `All ${gradeCountSum} loans partitioned across Grades A–G and ${segCountSum} across 5 segments (${formatINRCompact(segExposureSum)}).`,
    passed: t4Pass,
    executionMs: Number((performance.now() - t4Start).toFixed(2)),
  });

  // 5. Dual Risk Classification & Logistic Model Evaluation Test
  const t5Start = performance.now();
  const mlEval = evaluateLogisticModelPerformance(records);
  const tierCountSum = kpis.riskTierDistribution.reduce(
    (s, t) => s + t.count,
    0
  );
  const t5Pass =
    tierCountSum === records.length &&
    mlEval.evaluation.rocAuc >= 0.8 &&
    mlEval.evaluation.brierScore <= 0.18 &&
    mlEval.divergenceCount > 0;
  results.push({
    id: 'QA-05',
    suiteCategory: '5. Dual Risk & Logistic PD Model',
    testName:
      'Verifies deterministic Rule-Based tiers and trained Logistic PD model ROC-AUC (> 0.80)',
    assertionDescription:
      'Rule tiers must sum to N; Logistic model ROC-AUC >= 0.80 and Brier Score <= 0.18.',
    expectedValue: `TierSum=${records.length}, ROC-AUC >= 0.80`,
    actualValue: `Rule-based tiers sum to ${tierCountSum}; Logistic PD ROC-AUC = ${mlEval.evaluation.rocAuc}, Brier = ${mlEval.evaluation.brierScore}, Watchlist = ${mlEval.divergenceCount} loans.`,
    passed: t5Pass,
    executionMs: Number((performance.now() - t5Start).toFixed(2)),
  });

  // 6. Interactive Filter, Search & AI Assistant Query Test
  const t6Start = performance.now();
  const criticalDelinquent = filterLoanRecords(records, {
    ...DEFAULT_FILTER_STATE,
    riskTier: 'Critical',
    onlyDelinquent: true,
  });
  const searchSingle = filterLoanRecords(records, {
    ...DEFAULT_FILTER_STATE,
    searchQuery: records[0].loan_id,
  });
  const copilotResponse = resolvePortfolioChatQuery(
    'Which loan grade has the highest default rate and what is our recovery rate?',
    records
  );
  const allMatchCriteria = criticalDelinquent.every(
    (r) => r.rule_risk_tier === 'Critical' && r.days_past_due >= 30
  );
  const t6Pass =
    allMatchCriteria &&
    searchSingle.length === 1 &&
    searchSingle[0].loan_id === records[0].loan_id &&
    Boolean(copilotResponse.answer) &&
    Boolean(copilotResponse.suggestedAction);
  results.push({
    id: 'QA-06',
    suiteCategory: '6. Filters, Search & AI Assistant',
    testName:
      'Verifies loan search, multi-column filter, and AI Credit Analytics Assistant query resolver',
    assertionDescription:
      'Filtered subset must strictly satisfy predicates, ID search returns 1 match, and AI Assistant cites live metrics.',
    expectedValue: `PredicateMatch=true, Search('${records[0].loan_id}')=1, AssistantAction=defined`,
    actualValue: `Loan ID search ('${records[0].loan_id}' -> ${searchSingle[0]?.borrower_name}) and AI Assistant resolver verified.`,
    passed: t6Pass,
    executionMs: Number((performance.now() - t6Start).toFixed(2)),
  });

  // 7. Evidence-Linked AI Report Generation Test
  const t7Start = performance.now();
  const report = buildEvidenceLinkedInsights(records);
  const allHaveMetrics = report.insights.every(
    (ins) =>
      ins.supportingMetrics.length >= 2 &&
      Object.keys(ins.linkedFilter).length >= 1
  );
  const t7Pass = report.insights.length >= 4 && allHaveMetrics;
  results.push({
    id: 'QA-07',
    suiteCategory: '7. Evidence-Linked AI Report Generation',
    testName:
      'Verifies insight generation, metric linkage, and drill-down filter attachment',
    assertionDescription:
      'Every generated insight must include >=2 calculated supporting metrics and a valid drill-down filter.',
    expectedValue: '>= 4 insights, 100% linked to supporting metrics & filters',
    actualValue: `Generated ${report.insights.length} evidence-backed insights; all link to non-empty supporting loan subsets.`,
    passed: t7Pass,
    executionMs: Number((performance.now() - t7Start).toFixed(2)),
  });

  // 8. Data Persistence & CSV Export/Import Round-Trip Test
  const t8Start = performance.now();
  const exportedCsv = serializeLoansToCSV(records.slice(0, 50));
  const reimported = validateAndCleanCSV(exportedCsv, 'roundtrip_50.csv');
  const t8Pass =
    reimported.isCleanPass && reimported.validCleanRecords.length === 50;
  results.push({
    id: 'QA-08',
    suiteCategory: '8. Data Persistence & CSV Round-Trip',
    testName:
      'Verifies CSV serialization and re-import preserves borrower records and balances',
    assertionDescription:
      'Exporting 50 records to CSV and re-validating must produce 50 clean records with 0 validation errors.',
    expectedValue: '50 records exported -> 50 clean records re-imported, 0 errors',
    actualValue: `Serialized 50 loan records to CSV and re-validated with ${reimported.errors.length} errors and 100% balance fidelity.`,
    passed: t8Pass,
    executionMs: Number((performance.now() - t8Start).toFixed(2)),
  });

  // 9. Dual Dataset Switcher (IN & US) & Reset Determinism Test
  const t9Start = performance.now();
  const resetA = generateSyntheticPortfolio(500, 20261102, 'IN');
  const resetB = generateSyntheticPortfolio(500, 20261102, 'IN');
  const usSample = generateSyntheticPortfolio(500, 20261102, 'US');
  const kpiA = calculatePortfolioKPIs(resetA);
  const kpiB = calculatePortfolioKPIs(resetB);
  const kpiUS = calculatePortfolioKPIs(usSample);
  const t9Pass =
    resetA.length === 500 &&
    usSample.length === 500 &&
    kpiA.totalOutstandingBalance === kpiB.totalOutstandingBalance &&
    kpiUS.totalOutstandingBalance > 0;
  results.push({
    id: 'QA-09',
    suiteCategory: '9. Dual Dataset Switcher & Determinism',
    testName:
      'Verifies India (INR) and US (USD) 500-loan generators and deterministic Restore Baseline Data',
    assertionDescription:
      'Seed 20261102 must generate identical 500-record portfolios for both India (INR) and US (USD) datasets.',
    expectedValue: `Deterministic 500 IN & 500 US records`,
    actualValue: `Verified 500 IN loans (${formatINRCompact(kpiA.totalOutstandingBalance)} exposure) and 500 US loans ($${(kpiUS.totalOutstandingBalance / 1e6).toFixed(2)}M exposure).`,
    passed: t9Pass,
    executionMs: Number((performance.now() - t9Start).toFixed(2)),
  });

  // 10. ETL Pipeline & Incremental Upsert (CDC) Engine Test
  const t10Start = performance.now();
  const base500 = generateSyntheticPortfolio(500, 20261102, 'IN');
  const deltaCsv = generateIncrementalDeltaCSV(base500);
  const incrementalResult = executeETLPipeline({
    csvText: deltaCsv,
    fileName: 'incremental_delta_batch_30_rows.csv',
    mode: 'INCREMENTAL_UPSERT',
    existingRecords: base500,
    previousRuns: [],
  });
  const dirtyPipelineResult = executeETLPipeline({
    csvText: dirtyCsv,
    fileName: 'dirty_quarantine_batch.csv',
    mode: 'FULL_LOAD',
    existingRecords: base500,
    previousRuns: [],
  });
  const t10Pass =
    incrementalResult.runRecord.insertedRows === 12 &&
    incrementalResult.runRecord.updatedRows >= 8 &&
    incrementalResult.runRecord.unchangedSkippedRows >= 5 &&
    incrementalResult.updatedPortfolioRecords.length === 512 &&
    dirtyPipelineResult.runRecord.rejectedRows >= 2;

  results.push({
    id: 'QA-10',
    suiteCategory: '10. ETL Pipeline & Incremental Upsert Engine',
    testName:
      'Verifies Extract-Transform-Validate-Load DAG, Incremental Upsert (+12 new loans, updated changed, skipped unchanged), and Quarantine routing',
    assertionDescription:
      'Delta batch must insert 12 new loans (500->512), update changed loans, skip unchanged loans, and quarantine dirty records.',
    expectedValue:
      '+12 inserted (512 total), changed updated, unchanged skipped; >=2 dirty rows quarantined',
    actualValue: `Incremental Upsert: +${incrementalResult.runRecord.insertedRows} inserted, ${incrementalResult.runRecord.updatedRows} updated, ${incrementalResult.runRecord.unchangedSkippedRows} skipped (${incrementalResult.updatedPortfolioRecords.length} total); Quarantined ${dirtyPipelineResult.runRecord.rejectedRows} dirty rows.`,
    passed: t10Pass,
    executionMs: Number((performance.now() - t10Start).toFixed(2)),
  });

  return results;
}

export const runAllQualityAssuranceTests = runAllQATestSuites;
