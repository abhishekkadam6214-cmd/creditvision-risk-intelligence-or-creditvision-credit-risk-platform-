/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { CurrencyCode } from '../utils/formatters';

export type DatasetMarket = 'IN' | 'US' | 'CUSTOM';

export type LoanGrade = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G';

export type EmploymentLength =
  | '< 1 year'
  | '1-3 years'
  | '3-5 years'
  | '5-10 years'
  | '10+ years';

export type HomeOwnership = 'MORTGAGE' | 'OWN' | 'RENT';

export type LoanType =
  | 'SME Working Capital'
  | 'Commercial Real Estate'
  | 'Personal Unsecured'
  | 'Auto Financing'
  | 'Equipment Leasing';

export type LoanStatus =
  | 'Active - Current'
  | 'Grace Period (1-29 DPD)'
  | 'Delinquent (30-59 DPD)'
  | 'Delinquent (60-89 DPD)'
  | 'Default / NPA (90+ DPD)'
  | 'Paid Off';

export type RuleRiskTier = 'Low' | 'Moderate' | 'Elevated' | 'Critical';

export type CustomerSegmentName =
  | 'Prime Institutional'
  | 'Core Growth Retail'
  | 'Leveraged Expansion'
  | 'Cash-Flow Stressed'
  | 'High-Risk Subprime';

export type IndianBankingRegion =
  | 'Mumbai MMR & West'
  | 'Delhi NCR & North'
  | 'Bengaluru & South'
  | 'Chennai & East Coast'
  | 'Kolkata & East';

export type USBankingRegion =
  | 'Northeast Corridor (NY/BOS)'
  | 'Southeast & Mid-Atlantic'
  | 'Midwest Industrial (CHI)'
  | 'Southwest & Texas'
  | 'West Coast Pacific (SF/LA)';

export interface MonthlyRepaymentRecord {
  month: string; // YYYY-MM
  scheduledAmount: number;
  actualPaidAmount: number;
  endingBalance: number;
  daysLate: number;
  status: 'On Time' | 'Partial' | 'Missed';
}

export interface LoanRecord {
  loan_id: string;
  customer_id: string;
  anonymized_borrower_id: string;
  borrower_name: string;
  loan_type: LoanType;
  loan_grade: LoanGrade;
  customer_segment: CustomerSegmentName;
  segment_rule_reason: string;
  origination_date: string;
  principal_amount: number;
  interest_rate: number; // Annual %
  tenure_months: number;
  months_elapsed: number;
  monthly_installment: number;
  total_scheduled_to_date: number;
  total_repaid_amount: number;
  outstanding_balance: number;
  overdue_amount: number;
  days_past_due: number;
  loan_status: LoanStatus;
  credit_score: number; // CIBIL 300-900 (IN) or FICO 300-850 (US)
  debt_to_income: number; // % (DTI / FOIR)
  annual_income: number;
  employment_length: EmploymentLength;
  home_ownership: HomeOwnership;
  previous_default: boolean;
  default_indicator: 0 | 1; // 1 if 90+ DPD or defaulted
  collateral_coverage_ratio: number;
  payment_utilization_ratio: number; // %
  rule_risk_score: number; // 0-100 deterministic score
  rule_risk_tier: RuleRiskTier;
  ml_default_probability: number; // 0-1 logistic model PD
  ml_risk_tier: RuleRiskTier;
  expected_loss: number;
  eligible_recovery_balance: number;
  recovery_amount: number;
  collection_recovery_fee: number;
  recovery_rate: number; // %
  region: string;
  repayment_history: MonthlyRepaymentRecord[];
}

export interface PortfolioKPIs {
  totalLoans: number;
  activeLoans: number;
  totalPrincipalAmount: number;
  averageLoanAmount: number;
  totalOutstandingBalance: number;
  totalScheduledToDate: number;
  totalRepaidAmount: number;
  overallRepaymentRate: number;
  delinquentAccountCount: number; // DPD >= 30
  delinquencyRateByCount: number;
  defaultedLoanCount: number; // default_indicator === 1 (90+ DPD)
  defaultRateByCount: number;
  defaultExposure: number;
  defaultRateByExposure: number;
  totalOverdueAmount: number;
  par30Amount: number;
  par30Rate: number;
  par90Amount: number;
  par90Rate: number;
  weightedAvgInterestRate: number;
  avgCreditScore: number;
  avgDebtToIncome: number;
  avgRuleRiskScore: number;
  avgMlDefaultProbability: number;
  totalExpectedLoss: number;
  totalEligibleRecoveryBalance: number;
  totalRecoveredAmount: number;
  overallRecoveryRate: number;
  riskTierDistribution: {
    tier: RuleRiskTier;
    count: number;
    outstandingBalance: number;
    overdueAmount: number;
    shareOfExposure: number;
  }[];
  monthlyTrends: {
    month: string;
    scheduledTotal: number;
    repaidTotal: number;
    repaymentRate: number;
    delinquencyRate: number;
    overdueExposure: number;
  }[];
}

export interface GradePerformanceMetric {
  grade: LoanGrade;
  loanCount: number;
  shareOfCount: number;
  totalPrincipal: number;
  totalExposure: number;
  shareOfExposure: number;
  averageLoanAmount: number;
  defaultCount: number;
  defaultRate: number;
  delinquentCount: number;
  delinquencyRate: number;
  avgInterestRate: number;
  avgCreditScore: number;
  avgDTI: number;
  overdueAmount: number;
  eligibleRecoveryBalance: number;
  recoveredAmount: number;
  recoveryRate: number;
}

export interface PurposePerformanceMetric {
  purpose: LoanType;
  loanCount: number;
  shareOfCount: number;
  totalPrincipal: number;
  totalExposure: number;
  shareOfExposure: number;
  averageLoanAmount: number;
  defaultCount: number;
  defaultRate: number;
  delinquentCount: number;
  delinquencyRate: number;
  avgInterestRate: number;
  avgDTI: number;
  overdueAmount: number;
  eligibleRecoveryBalance: number;
  recoveredAmount: number;
  recoveryRate: number;
}

export interface HistogramBin {
  label: string;
  min: number;
  max: number;
  count: number;
  shareOfLoans: number;
  defaultCount: number;
  defaultRate: number;
  totalExposure: number;
}

export interface RecoveryAnalyticsSummary {
  defaultedLoanCount: number;
  totalEligibleExposure: number;
  totalRecoveredAmount: number;
  totalNetRecoveredAmount: number;
  totalCollectionFees: number;
  unrecoveredExposure: number;
  overallRecoveryRate: number;
  byGrade: {
    grade: LoanGrade;
    defaultCount: number;
    eligibleExposure: number;
    recoveredAmount: number;
    recoveryRate: number;
  }[];
  byPurpose: {
    purpose: LoanType;
    defaultCount: number;
    eligibleExposure: number;
    recoveredAmount: number;
    recoveryRate: number;
  }[];
  recoveryTrends: {
    quarter: string;
    eligibleExposure: number;
    recoveredAmount: number;
    recoveryRate: number;
  }[];
}

export interface DatasetColumnAudit {
  columnName: string;
  dataType:
    | 'String (Identifier)'
    | 'Categorical'
    | 'Monetary (Numeric)'
    | 'Percentage / Ratio'
    | 'Integer'
    | 'Boolean'
    | 'Date (ISO)';
  meaning: string;
  nonNullCount: number;
  missingCount: number;
  missingPercentage: number;
  validRangeOrValues: string;
  observedMinMaxOrSample: string;
  supportedKPIs: string[];
}

export interface MetricDictionaryItem {
  metricName: string;
  category:
    | 'Portfolio Overview'
    | 'Credit Risk & Default'
    | 'Delinquency & DPD'
    | 'Repayment & Recovery'
    | 'Borrower Segmentation';
  requiredFields: string[];
  formulaDefinition: string;
  unit: string;
  availabilityStatus: 'Available (Live Calculated)' | 'Conditional';
}

export interface SegmentMetricSummary {
  segment: CustomerSegmentName;
  ruleDefinition: string;
  loanCount: number;
  totalPrincipal: number;
  outstandingBalance: number;
  shareOfPortfolio: number;
  repaidAmount: number;
  scheduledAmount: number;
  repaymentRate: number;
  delinquentCount: number;
  delinquencyRate: number;
  defaultCount: number;
  defaultRate: number;
  overdueBalance: number;
  shareOfOverdue: number;
  avgCreditScore: number;
  avgDTI: number;
  avgLoanAmount: number;
  avgRuleRiskScore: number;
  avgMlPD: number;
}

export interface DPDBucketSummary {
  bucket:
    | '0 DPD (Standard)'
    | '1-29 DPD (SMA-0)'
    | '30-59 DPD (SMA-1)'
    | '60-89 DPD (SMA-2)'
    | '90+ DPD (GNPA / Default)';
  loanCount: number;
  shareOfLoans: number;
  outstandingExposure: number;
  shareOfExposure: number;
  overdueAmount: number;
  avgCreditScore: number;
}

export interface LoanTypeDelinquencySummary {
  loanType: LoanType;
  totalCount: number;
  outstandingExposure: number;
  delinquentCount: number;
  delinquencyRate: number;
  overdueAmount: number;
  par30Rate: number;
  repaymentRate: number;
}

export interface LogisticModelEvaluation {
  intercept: number;
  coefficients: {
    feature: string;
    weight: number;
    interpretation: string;
  }[];
  rocAuc: number;
  brierScore: number;
  ksStatistic: number;
  precisionAtTopDecile: number;
  recallAtThreshold: number;
  confusionMatrix: {
    truePositive: number;
    falsePositive: number;
    trueNegative: number;
    falseNegative: number;
  };
}

export interface AIInsightItem {
  id: string;
  category:
    | 'Delinquency Surge'
    | 'Segment Concentration'
    | 'Early Warning Divergence'
    | 'Repayment Velocity';
  severity: 'Critical' | 'High' | 'Moderate' | 'Positive';
  headline: string;
  observation: string;
  businessImplication: string;
  recommendedAction: string;
  supportingMetrics: {
    label: string;
    value: string;
  }[];
  linkedFilter: Partial<PortfolioFilterState>;
  reviewStatus: 'Pending Review' | 'Approved' | 'Flagged for Audit';
  analystNotes: string;
}

export interface AIInsightsReport {
  generatedAt: string;
  modelSource: string;
  executiveSummary: string;
  insights: AIInsightItem[];
}

export interface PortfolioFilterState {
  searchQuery: string;
  loanType: LoanType | 'ALL';
  loanGrade: LoanGrade | 'ALL';
  loanStatus: LoanStatus | 'ALL';
  riskTier: RuleRiskTier | 'ALL';
  customerSegment: CustomerSegmentName | 'ALL';
  employmentLength: EmploymentLength | 'ALL';
  defaultStatus: 'ALL' | 'DEFAULTED' | 'NON_DEFAULTED';
  region: string | 'ALL';
  minAmount: number;
  maxAmount: number;
  minDTI: number;
  maxDTI: number;
  tenureMonths: number | 'ALL';
  onlyDelinquent: boolean;
  onlyModelDivergence: boolean;
}

export interface CSVValidationError {
  rowNumber: number;
  loanId: string;
  field: string;
  issueType:
    | 'Missing Value'
    | 'Invalid Data Type'
    | 'Duplicate ID'
    | 'Out of Bounds';
  rawValue: string;
  remediation: string;
}

export interface CSVValidationResult {
  fileName: string;
  totalRowsRead: number;
  validCleanRecords: LoanRecord[];
  errors: CSVValidationError[];
  duplicateIdsRemoved: number;
  missingValuesImputedOrDropped: number;
  invalidTypeRowsDropped: number;
  isCleanPass: boolean;
}

/**
 * Data Engineering & ETL Pipeline Types (Features A, B, C, D, E, F)
 */
export type ETLPipelineMode = 'FULL_LOAD' | 'INCREMENTAL_UPSERT';

export interface ETLStageLog {
  stage: 'EXTRACT' | 'TRANSFORM' | 'VALIDATE' | 'LOAD';
  durationMs: number;
  inputRows: number;
  outputRows: number;
  details: string;
  status: 'SUCCESS' | 'WARNING' | 'FAILED';
}

export interface RejectedRecordItem {
  rowNumber: number;
  loanId: string;
  customerId: string;
  rawPayload: Record<string, string>;
  rejectionReasons: string[];
  failedCheckCategory:
    | 'Missing Borrower ID'
    | 'Duplicate Business Key'
    | 'Negative/Invalid Amount'
    | 'Invalid Date'
    | 'Referential Integrity'
    | 'Invalid Category'
    | 'Out of Bounds Score';
}

export interface DataQualityCheckSummary {
  checkId: string;
  checkName: string;
  category:
    | 'Completeness'
    | 'Uniqueness'
    | 'Data Type & Domain'
    | 'Temporal Validity'
    | 'Financial Integrity'
    | 'Referential Integrity';
  recordsChecked: number;
  passedCount: number;
  failedCount: number;
  passRate: number;
  status: 'PASS' | 'WARN' | 'FAIL';
  description: string;
}

export interface ETLPipelineRunRecord {
  runId: string;
  fileName: string;
  fileChecksum: string;
  fileSizeBytes: number;
  isDuplicateFile: boolean;
  mode: ETLPipelineMode;
  startedAt: string;
  completedAt: string;
  durationMs: number;
  extractedRows: number;
  transformedRows: number;
  loadedRows: number;
  insertedRows: number;
  updatedRows: number;
  unchangedSkippedRows: number;
  rejectedRows: number;
  duplicateKeysRemoved: number;
  missingValuesImputed: number;
  status: 'SUCCESS' | 'PARTIAL_SUCCESS' | 'FAILED';
  errorMessage?: string;
  stageLogs: ETLStageLog[];
  rejectedRecords: RejectedRecordItem[];
  qualityChecks: DataQualityCheckSummary[];
}

export interface QATestCaseResult {
  id: string;
  suiteCategory: string;
  testName: string;
  assertionDescription: string;
  expectedValue: string;
  actualValue: string;
  passed: boolean;
  executionMs: number;
}

export type ActiveModuleId =
  | 'dashboard'          // Page 1: Portfolio Overview
  | 'loan_analytics'     // Page 2: Loan Analytics
  | 'grade_analysis'     // Page 3: Loan Grade Analysis
  | 'purpose_analysis'   // Loan Purpose Analysis
  | 'segmentation'       // Page 4: Borrower Segmentation
  | 'risk'               // Page 5: Credit Risk Overview
  | 'delinquency'        // Page 6: Delinquency Analysis
  | 'repayment'          // Page 7: Repayment & Payment Analytics
  | 'recovery'           // Page 8: Recovery Analytics
  | 'portfolio'          // Page 9: Data Explorer
  | 'etl_pipeline'       // Data Engineering: ETL Pipeline & Incremental Load Studio
  | 'data'               // Page 10: Data Quality & Quarantine Engine
  | 'database_arch'      // Data Engineering: MySQL & Star-Schema Warehouse Overview
  | 'reports'            // Page 11: Analytics Reports
  | 'insights'           // Page 12: AI Credit Analytics Assistant
  | 'profile'            // Administration: Abhishek Kadam Professional Profile
  | 'settings';          // Administration: Documentation & QA Settings

export type ReportTypeId =
  | 'portfolio_overview'
  | 'grade_performance'
  | 'borrower_segmentation'
  | 'default_analysis'
  | 'loan_purpose'
  | 'dti_analysis'
  | 'data_quality';

export interface GuidedDemoStep {
  stepNumber: number;
  title: string;
  module: ActiveModuleId;
  narration: string;
  keyTakeaway: string;
  metricHighlight: string;
}

export type StressScenarioId =
  | 'baseline'
  | 'rbi_repo_hike_125bps'
  | 'msme_supply_chain_shock'
  | 'severe_stagflation';

export interface StressTestSimulationResult {
  scenarioId: StressScenarioId;
  scenarioName: string;
  description: string;
  rateShockBps: number;
  projectedPar30Rate: number;
  par30DeltaBps: number;
  projectedDelinquentCount: number;
  projectedExpectedLoss: number;
  expectedLossDelta: number;
  additionalCapitalBufferRequired: number;
  impactedCriticalLoans: number;
}

export interface ChatActionPayload {
  label: string;
  targetModule: ActiveModuleId;
  filterPatch?: Partial<PortfolioFilterState>;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
  citedMetrics?: { label: string; value: string }[];
  suggestedAction?: ChatActionPayload;
}
