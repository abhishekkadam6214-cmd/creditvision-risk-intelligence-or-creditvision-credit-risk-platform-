/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  LayoutDashboard,
  BarChart3,
  Award,
  Layers,
  Users,
  ShieldAlert,
  AlertOctagon,
  TrendingUp,
  RotateCcw,
  FileSpreadsheet,
  Database,
  FileText,
  Sparkles,
  Settings,
  Play,
  Bot,
  Search,
  Download,
  ChevronRight,
  Workflow,
  Server,
  UserCheck,
  PanelLeftClose,
  PanelLeftOpen,
  Menu,
  X,
} from 'lucide-react';
import { AIBusinessInsightsView } from './components/AIBusinessInsightsView';
import { AIChatbotCopilot } from './components/AIChatbotCopilot';
import { AnalyticsReportsView } from './components/AnalyticsReportsView';
import { CustomerSegmentationView } from './components/CustomerSegmentationView';
import { DatabaseArchitectureView } from './components/DatabaseArchitectureView';
import { DataManagementView } from './components/DataManagementView';
import { DelinquencyAnalysisView } from './components/DelinquencyAnalysisView';
import { ETLPipelineStudioView } from './components/ETLPipelineStudioView';
import { ExecutiveDashboardView } from './components/ExecutiveDashboardView';
import { GuidedDemoOverlay } from './components/GuidedDemoOverlay';
import { LoanAnalyticsView } from './components/LoanAnalyticsView';
import { LoanDetailDrawer } from './components/LoanDetailDrawer';
import { LoanGradePurposeView } from './components/LoanGradePurposeView';
import { LoanPortfolioView } from './components/LoanPortfolioView';
import { PortfolioRiskMonitoringView } from './components/PortfolioRiskMonitoringView';
import { RepaymentRecoveryView } from './components/RepaymentRecoveryView';
import { SettingsDocumentationView } from './components/SettingsDocumentationView';
import { AbhishekProfileView } from './components/AbhishekProfileView';
import { generateSyntheticPortfolio } from './data/syntheticGenerator';
import {
  ActiveModuleId,
  AIInsightItem,
  AIInsightsReport,
  DatasetMarket,
  ETLPipelineRunRecord,
  GuidedDemoStep,
  LoanRecord,
  PortfolioFilterState,
} from './types/credit';
import {
  buildEvidenceLinkedInsights,
  calculateDelinquencyAnalysis,
  calculatePortfolioKPIs,
  calculateSegmentMetrics,
  DEFAULT_FILTER_STATE,
  evaluateLogisticModelPerformance,
  filterLoanRecords,
  serializeLoansToCSV,
} from './utils/analyticsEngine';
import { createInitialBaselinePipelineRun } from './utils/etlPipelineEngine';
import {
  CurrencyCode,
  formatCurrencyCompact,
} from './utils/formatters';

const LOCAL_STORAGE_KEY = 'creditvision_enterprise_portfolio_v3';
const LEAD_AVATAR_PATH =
  '/assets/aistudio/image_c3c1e1f4.png';

export default function App() {
  const [market, setMarket] = useState<DatasetMarket>('IN');
  const currency: CurrencyCode = market === 'US' ? 'USD' : 'INR';
  const [avatarImgError, setAvatarImgError] = useState<boolean>(false);

  // Initialize immediately with 500 deterministic records so there is zero blank state
  const [records, setRecords] = useState<LoanRecord[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as LoanRecord[];
        if (
          Array.isArray(parsed) &&
          parsed.length > 0 &&
          parsed[0]?.loan_grade &&
          parsed[0]?.anonymized_borrower_id
        ) {
          return parsed;
        }
      }
    } catch {
      // ignore localStorage read errors
    }
    return generateSyntheticPortfolio(500, 20261102, 'IN');
  });

  const [datasetLabel, setDatasetLabel] = useState<string>(
    'India Institutional Portfolio (500 Loans · INR ₹)'
  );
  const [activeModule, setActiveModule] = useState<ActiveModuleId>('dashboard');
  const [filters, setFilters] =
    useState<PortfolioFilterState>(DEFAULT_FILTER_STATE);
  const [selectedLoan, setSelectedLoan] = useState<LoanRecord | null>(null);
  const [dashboardRegion, setDashboardRegion] = useState<string>('ALL');
  const [globalSearchInput, setGlobalSearchInput] = useState<string>('');

  // Left Slide Sidebar State (Desktop collapsible + Mobile slide drawer)
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState<boolean>(false);
  const [isMobileSlideOpen, setIsMobileSlideOpen] = useState<boolean>(false);

  // ETL Pipeline Run History State
  const [pipelineHistory, setPipelineHistory] = useState<ETLPipelineRunRecord[]>(
    () => [createInitialBaselinePipelineRun(records)]
  );

  // AI Credit Analytics Assistant State
  const [isCopilotOpen, setIsCopilotOpen] = useState<boolean>(false);

  // AI Business Insights State
  const [aiReport, setAiReport] = useState<AIInsightsReport>(() =>
    buildEvidenceLinkedInsights(records, currency)
  );
  const [isGeneratingInsights, setIsGeneratingInsights] =
    useState<boolean>(false);
  const [insightsNotice, setInsightsNotice] = useState<string | null>(null);

  // Guided Recruiter Demo State
  const [isDemoActive, setIsDemoActive] = useState<boolean>(false);
  const [demoStepIndex, setDemoStepIndex] = useState<number>(0);
  const [isDemoAutoPlaying, setIsDemoAutoPlaying] = useState<boolean>(false);
  const [demoSecondsRemaining, setDemoSecondsRemaining] = useState<number>(7);

  // Hydrate from server persistence on mount if available
  useEffect(() => {
    fetch('/api/portfolio?market=IN')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (
          data &&
          Array.isArray(data.records) &&
          data.records.length > 0 &&
          data.records[0]?.loan_grade
        ) {
          setRecords(data.records);
          localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(data.records));
        }
        if (
          data &&
          Array.isArray(data.pipelineHistory) &&
          data.pipelineHistory.length > 0
        ) {
          setPipelineHistory(data.pipelineHistory);
        }
      })
      .catch(() => {
        // Local fallback already active
      });
  }, []);

  // Recompute full-portfolio metrics dynamically from `records`
  const kpis = useMemo(() => calculatePortfolioKPIs(records), [records]);
  const segments = useMemo(() => calculateSegmentMetrics(records), [records]);
  const { dpdBuckets, loanTypeBreakdown } = useMemo(
    () => calculateDelinquencyAnalysis(records),
    [records]
  );
  const mlSummary = useMemo(
    () => evaluateLogisticModelPerformance(records),
    [records]
  );
  const filteredRecords = useMemo(
    () => filterLoanRecords(records, filters),
    [records, filters]
  );

  // Dashboard-scoped metrics when Regional Banking Hub filter is active
  const dashboardScopedRecords = useMemo(() => {
    if (dashboardRegion === 'ALL') return records;
    return records.filter((r) => r.region === dashboardRegion);
  }, [records, dashboardRegion]);

  const dashboardKpis = useMemo(
    () => calculatePortfolioKPIs(dashboardScopedRecords),
    [dashboardScopedRecords]
  );
  const dashboardSegments = useMemo(
    () => calculateSegmentMetrics(dashboardScopedRecords),
    [dashboardScopedRecords]
  );

  // Keep baseline AI report synced when underlying records or currency change
  useEffect(() => {
    setAiReport(buildEvidenceLinkedInsights(records, currency));
  }, [records, currency]);

  // Switch between India (INR ₹) and US (USD $) datasets
  const handleSwitchMarket = useCallback((targetMarket: 'IN' | 'US') => {
    const generated = generateSyntheticPortfolio(500, 20261102, targetMarket);
    setMarket(targetMarket);
    setRecords(generated);
    setDatasetLabel(
      targetMarket === 'IN'
        ? 'India Institutional Portfolio (500 Loans · INR ₹)'
        : 'US Institutional Portfolio (500 Loans · USD $)'
    );
    setFilters(DEFAULT_FILTER_STATE);
    setDashboardRegion('ALL');
    setSelectedLoan(null);
    if (targetMarket === 'IN') {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(generated));
    }
  }, []);

  // Identify highest-overdue segment for the Guided Demo
  const topOverdueSegment = useMemo(() => {
    const sorted = [...segments].sort(
      (a, b) => b.overdueBalance - a.overdueBalance
    );
    return sorted[0] || segments[0];
  }, [segments]);

  // Build the 9-Step Recruiter Guided Demo definition with live calculated figures
  const guidedDemoSteps: GuidedDemoStep[] = useMemo(() => {
    return [
      {
        stepNumber: 1,
        title: '01. Open the Credit Portfolio Overview',
        module: 'dashboard',
        narration: `CREDITVISION has loaded ${kpis.totalLoans} lending facilities across Grades A–G and 5 loan purposes. All KPIs and histograms are calculated directly from the underlying dataset.`,
        keyTakeaway: `Total Principal: ${formatCurrencyCompact(kpis.totalPrincipalAmount, currency)} · Active Exposure: ${formatCurrencyCompact(kpis.totalOutstandingBalance, currency)} · Avg Rate: ${kpis.weightedAvgInterestRate}%.`,
        metricHighlight: `${kpis.totalLoans} Facilities`,
      },
      {
        stepNumber: 2,
        title: '02. Inspect ETL Pipeline & Incremental Upsert Engine',
        module: 'etl_pipeline',
        narration: `In ETL Pipeline Studio, we run real Extract → Transform → Validate → Load workflows with Pre-Ingestion Schema Preview, 6 Data Quality Gates, Quarantine Inspection, and Incremental Upsert.`,
        keyTakeaway: `Supports both Incremental Upsert (Delta CDC) and Full Reload with full MySQL transaction logging.`,
        metricHighlight: `${pipelineHistory.length} Pipeline Runs`,
      },
      {
        stepNumber: 3,
        title: '03. Inspect MySQL 3NF & Kimball Star-Schema Warehouse',
        module: 'database_arch',
        narration: `In MySQL & Star Schema Architecture, we inspect the 7 normalized 3NF OLTP entities and 4 Kimball Star-Schema analytical tables (fact_loan_performance, dim_customer, dim_loan_grade, dim_date).`,
        keyTakeaway: `Live row counts and interactive REST API testing verify end-to-end backend integration.`,
        metricHighlight: `11 Relational Tables`,
      },
      {
        stepNumber: 4,
        title: '04. Identify Borrower Segment with Highest Overdue',
        module: 'segmentation',
        narration: `In Borrower Segmentation, "${topOverdueSegment?.segment}" contributes ${formatCurrencyCompact(topOverdueSegment?.overdueBalance || 0, currency)} (${topOverdueSegment?.shareOfOverdue}% of all portfolio overdue balances) with a ${topOverdueSegment?.defaultRate}% default rate.`,
        keyTakeaway: `Borrowers in this segment average ${topOverdueSegment?.avgDTI}% DTI and a ${topOverdueSegment?.avgCreditScore} credit score.`,
        metricHighlight: `${topOverdueSegment?.shareOfOverdue}% of Overdue`,
      },
      {
        stepNumber: 5,
        title: '05. Drill Down into Data Explorer Ledger',
        module: 'portfolio',
        narration: `We now drill down directly into Data Explorer pre-filtered to the ${topOverdueSegment?.delinquentCount} delinquent accounts inside "${topOverdueSegment?.segment}" with PII anonymization enabled.`,
        keyTakeaway: `Supports multi-column filtering, sorting, column visibility toggles, and filtered CSV export.`,
        metricHighlight: `${topOverdueSegment?.delinquentCount} Filtered Loans`,
      },
      {
        stepNumber: 6,
        title: '06. Inspect Individual Facility & Post-Default Recovery',
        module: 'recovery',
        narration: `Opening Recovery Analytics and the facility inspection drawer reveals 12-month repayment schedules and post-default recovery rates (${kpis.overallRecoveryRate}% overall recovery).`,
        keyTakeaway: `Recovery Rate = Amount Recovered (${formatCurrencyCompact(kpis.totalRecoveredAmount, currency)}) / Eligible Default Exposure (${formatCurrencyCompact(kpis.totalEligibleRecoveryBalance, currency)}).`,
        metricHighlight: `Recovery: ${kpis.overallRecoveryRate}%`,
      },
      {
        stepNumber: 7,
        title: '07. Review Credit Risk Overview & Dual Scoring Model',
        module: 'risk',
        narration: `In Credit Risk Overview, we inspect the multi-dimensional Risk Analysis Table and separate deterministic Rule-Based Risk Categories from our 5-Factor Logistic PD Model (ROC-AUC ${mlSummary.evaluation.rocAuc}).`,
        keyTakeaway: `Identifies ${mlSummary.divergenceCount} early-warning watchlist accounts ahead of 30+ DPD rules.`,
        metricHighlight: `ROC-AUC: ${mlSummary.evaluation.rocAuc}`,
      },
      {
        stepNumber: 8,
        title: '08. Generate AI Credit Analytics Report',
        module: 'insights',
        narration: `In AI Credit Analytics Assistant, we synthesize portfolio metrics via our server-side Gemini endpoint with explicit correlation-vs-causation guardrails.`,
        keyTakeaway: `Every finding links directly to supporting dataset metrics and requires human review.`,
        metricHighlight: `${aiReport.insights.length} Verified Findings`,
      },
      {
        stepNumber: 9,
        title: '09. Audit Data Quality & Abhishek Kadam Lead Profile',
        module: 'profile',
        narration: `Finally, we open Abhishek Kadam's Data Engineering & Credit Risk Lead Profile—highlighting end-to-end ETL architecture, MySQL warehousing, and verified QA test suites.`,
        keyTakeaway: `Click "Restore Baseline Data" or switch between India (INR) and US (USD) datasets at any time.`,
        metricHighlight: `10/10 QA Suites Passing`,
      },
    ];
  }, [
    kpis,
    currency,
    topOverdueSegment,
    mlSummary,
    aiReport.insights.length,
    pipelineHistory.length,
  ]);

  const handleGenerateGeminiInsights = useCallback(async () => {
    setIsGeneratingInsights(true);
    setInsightsNotice(null);
    try {
      const response = await fetch('/api/insights', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ records, currency }),
      });
      const data = await response.json();
      if (data?.report) {
        setAiReport(data.report);
      }
      if (data?.notice) {
        setInsightsNotice(data.notice);
      } else {
        setInsightsNotice(
          'Generated fresh executive credit insights via server-side Gemini 3.8 Flash endpoint.'
        );
      }
    } catch {
      setAiReport(buildEvidenceLinkedInsights(records, currency));
      setInsightsNotice(
        'Generated verified insights using local deterministic quantitative engine.'
      );
    } finally {
      setIsGeneratingInsights(false);
    }
  }, [records, currency]);

  const applyGuidedDemoStepSideEffects = useCallback(
    (stepIdx: number) => {
      const step = guidedDemoSteps[stepIdx];
      if (!step) return;

      setActiveModule(step.module);

      if (
        step.stepNumber === 1 ||
        step.stepNumber === 2 ||
        step.stepNumber === 3
      ) {
        setSelectedLoan(null);
        setDashboardRegion('ALL');
        setFilters(DEFAULT_FILTER_STATE);
      } else if (step.stepNumber === 4) {
        setSelectedLoan(null);
      } else if (step.stepNumber === 5) {
        setSelectedLoan(null);
        setFilters({
          ...DEFAULT_FILTER_STATE,
          customerSegment: topOverdueSegment?.segment || 'ALL',
          onlyDelinquent: true,
        });
      } else if (step.stepNumber === 6) {
        const targetLoans = records
          .filter((r) => r.default_indicator === 1)
          .sort((a, b) => b.recovery_amount - a.recovery_amount);
        if (targetLoans.length > 0) {
          setSelectedLoan(targetLoans[0]);
        }
      } else if (step.stepNumber === 7) {
        setSelectedLoan(null);
      } else if (step.stepNumber === 8) {
        setSelectedLoan(null);
        handleGenerateGeminiInsights();
      } else if (step.stepNumber === 9) {
        setSelectedLoan(null);
        setAiReport((prev) => ({
          ...prev,
          insights: prev.insights.map((ins) => ({
            ...ins,
            reviewStatus: 'Approved',
          })),
        }));
      }
    },
    [guidedDemoSteps, topOverdueSegment, records, handleGenerateGeminiInsights]
  );

  useEffect(() => {
    if (!isDemoActive || !isDemoAutoPlaying) return;

    const timer = setInterval(() => {
      setDemoSecondsRemaining((prev) => {
        if (prev <= 1) {
          if (demoStepIndex < guidedDemoSteps.length - 1) {
            const nextIdx = demoStepIndex + 1;
            setDemoStepIndex(nextIdx);
            applyGuidedDemoStepSideEffects(nextIdx);
            return 7;
          } else {
            setIsDemoAutoPlaying(false);
            return 0;
          }
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [
    isDemoActive,
    isDemoAutoPlaying,
    demoStepIndex,
    guidedDemoSteps.length,
    applyGuidedDemoStepSideEffects,
  ]);

  const handleStartGuidedDemo = () => {
    setIsDemoActive(true);
    setDemoStepIndex(0);
    setDemoSecondsRemaining(7);
    setIsDemoAutoPlaying(true);
    applyGuidedDemoStepSideEffects(0);
  };

  const handleSelectDemoStep = (index: number) => {
    setDemoStepIndex(index);
    setDemoSecondsRemaining(7);
    applyGuidedDemoStepSideEffects(index);
  };

  const handleNextDemoStep = () => {
    if (demoStepIndex < guidedDemoSteps.length - 1) {
      const nextIdx = demoStepIndex + 1;
      setDemoStepIndex(nextIdx);
      setDemoSecondsRemaining(7);
      applyGuidedDemoStepSideEffects(nextIdx);
    }
  };

  const handlePrevDemoStep = () => {
    if (demoStepIndex > 0) {
      const prevIdx = demoStepIndex - 1;
      setDemoStepIndex(prevIdx);
      setDemoSecondsRemaining(7);
      applyGuidedDemoStepSideEffects(prevIdx);
    }
  };

  const handleResetDemoData = async () => {
    const activeMkt = market === 'US' ? 'US' : 'IN';
    const fresh = generateSyntheticPortfolio(500, 20261102, activeMkt);
    setRecords(fresh);
    setDatasetLabel(
      activeMkt === 'IN'
        ? 'India Institutional Portfolio (500 Loans · INR ₹)'
        : 'US Institutional Portfolio (500 Loans · USD $)'
    );
    setFilters(DEFAULT_FILTER_STATE);
    setDashboardRegion('ALL');
    setSelectedLoan(null);
    if (activeMkt === 'IN') {
      localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(fresh));
    }
    try {
      const res = await fetch('/api/portfolio/reset', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ market: activeMkt }),
      });
      const data = await res.json();
      if (data?.pipelineHistory) {
        setPipelineHistory(data.pipelineHistory);
      } else {
        setPipelineHistory([createInitialBaselinePipelineRun(fresh)]);
      }
    } catch {
      setPipelineHistory([createInitialBaselinePipelineRun(fresh)]);
    }
  };

  const handleLoadNewPortfolio = async (
    newRecords: LoanRecord[],
    label: string
  ) => {
    setRecords(newRecords);
    setMarket('CUSTOM');
    setDatasetLabel(label);
    setFilters(DEFAULT_FILTER_STATE);
    setDashboardRegion('ALL');
    setSelectedLoan(null);
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(newRecords));
    try {
      await fetch('/api/portfolio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ records: newRecords }),
      });
    } catch {
      // local persistence already updated
    }
    setActiveModule('dashboard');
  };

  // Callback invoked when ETLPipelineStudioView commits a FULL_LOAD or INCREMENTAL_UPSERT
  const handlePipelineCommitRun = async (
    runRecord: ETLPipelineRunRecord,
    updatedRecords: LoanRecord[],
    label: string
  ) => {
    setRecords(updatedRecords);
    setDatasetLabel(label);
    setPipelineHistory((prev) => [runRecord, ...prev]);
    localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(updatedRecords));
    try {
      await fetch('/api/portfolio', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ records: updatedRecords }),
      });
    } catch {
      // local persistence already updated
    }
  };

  const handleNavigateWithFilter = (
    module: ActiveModuleId,
    filterPatch?: Partial<PortfolioFilterState>
  ) => {
    if (filterPatch) {
      setFilters({
        ...DEFAULT_FILTER_STATE,
        ...filterPatch,
      });
    }
    setActiveModule(module);
    setIsMobileSlideOpen(false);
  };

  const handleUpdateInsight = (id: string, patch: Partial<AIInsightItem>) => {
    setAiReport((prev) => ({
      ...prev,
      insights: prev.insights.map((item) =>
        item.id === id ? { ...item, ...patch } : item
      ),
    }));
  };

  const handleApproveAllInsights = () => {
    setAiReport((prev) => ({
      ...prev,
      insights: prev.insights.map((item) => ({
        ...item,
        reviewStatus: 'Approved',
      })),
    }));
  };

  const handleQuickExportCSV = () => {
    const csv = serializeLoansToCSV(filteredRecords);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `CREDITVISION_${market}_${filteredRecords.length}_records.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Grouped Left Slide Sidebar Structure
  const sidebarGroups: {
    groupTitle: string;
    items: {
      id: ActiveModuleId;
      label: string;
      shortLabel: string;
      icon: React.FC<{ className?: string }>;
      counter?: string;
    }[];
  }[] = [
    {
      groupTitle: 'OVERVIEW',
      items: [
        {
          id: 'dashboard',
          label: 'Portfolio Overview',
          shortLabel: 'Overview',
          icon: LayoutDashboard,
        },
      ],
    },
    {
      groupTitle: 'DATA ENGINEERING & ETL',
      items: [
        {
          id: 'etl_pipeline',
          label: 'ETL Pipeline Studio',
          shortLabel: 'ETL Studio',
          icon: Workflow,
          counter: `${pipelineHistory.length}`,
        },
        {
          id: 'database_arch',
          label: 'MySQL & Star Schema',
          shortLabel: 'DB Schema',
          icon: Server,
          counter: '11',
        },
        {
          id: 'data',
          label: 'Data Quality & Audit',
          shortLabel: 'DQ Engine',
          icon: Database,
          counter: '10/10',
        },
      ],
    },
    {
      groupTitle: 'LENDING ANALYTICS',
      items: [
        {
          id: 'loan_analytics',
          label: 'Loan Analytics',
          shortLabel: 'Loan Analytics',
          icon: BarChart3,
        },
        {
          id: 'grade_analysis',
          label: 'Loan Grade Analysis',
          shortLabel: 'Grade Analysis',
          icon: Award,
          counter: 'A–G',
        },
        {
          id: 'purpose_analysis',
          label: 'Loan Purpose Analysis',
          shortLabel: 'Purposes',
          icon: Layers,
          counter: '5',
        },
        {
          id: 'segmentation',
          label: 'Borrower Segmentation',
          shortLabel: 'Segmentation',
          icon: Users,
          counter: '5',
        },
      ],
    },
    {
      groupTitle: 'RISK INTELLIGENCE',
      items: [
        {
          id: 'risk',
          label: 'Credit Risk Overview',
          shortLabel: 'Credit Risk',
          icon: ShieldAlert,
        },
        {
          id: 'delinquency',
          label: 'Delinquency Analysis',
          shortLabel: 'Delinquency',
          icon: AlertOctagon,
          counter: `${kpis.delinquentAccountCount}`,
        },
      ],
    },
    {
      groupTitle: 'PAYMENT PERFORMANCE',
      items: [
        {
          id: 'repayment',
          label: 'Repayment Analytics',
          shortLabel: 'Repayments',
          icon: TrendingUp,
          counter: `${kpis.overallRepaymentRate}%`,
        },
        {
          id: 'recovery',
          label: 'Recovery Analytics',
          shortLabel: 'Recoveries',
          icon: RotateCcw,
          counter: `${kpis.overallRecoveryRate}%`,
        },
      ],
    },
    {
      groupTitle: 'REPORTING & ADMIN',
      items: [
        {
          id: 'portfolio',
          label: 'Data Explorer',
          shortLabel: 'Data Explorer',
          icon: FileSpreadsheet,
          counter: `${filteredRecords.length}`,
        },
        {
          id: 'reports',
          label: 'Analytics Reports',
          shortLabel: 'Reports',
          icon: FileText,
          counter: '7',
        },
        {
          id: 'insights',
          label: 'AI Credit Assistant',
          shortLabel: 'AI Assistant',
          icon: Sparkles,
        },
        {
          id: 'profile',
          label: 'Abhishek Kadam Profile',
          shortLabel: 'Lead Profile',
          icon: UserCheck,
        },
        {
          id: 'settings',
          label: 'Settings & Docs',
          shortLabel: 'Settings',
          icon: Settings,
        },
      ],
    },
  ];

  const allNavItems = sidebarGroups.flatMap((g) =>
    g.items.map((item) => ({ ...item, groupTitle: g.groupTitle }))
  );
  const currentActiveItem =
    allNavItems.find((i) => i.id === activeModule) || allNavItems[0];

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      {/* Strict 3-Zone Institutional Top Bar Contract (16px horizontal / 24px vertical link rhythm) */}
      <header className="sticky top-0 z-30 bg-white border-b border-slate-200 px-6 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            setActiveModule('dashboard');
          }}
          className="px-4 py-6 text-lg font-bold tracking-tight text-[#0F172A] whitespace-nowrap shrink-0 font-display"
        >
          CREDITVISION
        </a>

        {/* Zone 2: 5 concise single-line navigation links with strict 16px horizontal (px-4) and 24px vertical (py-6) padding */}
        <nav className="hidden md:flex items-center text-sm font-medium text-slate-600">
          {[
            { id: 'dashboard' as ActiveModuleId, label: 'Portfolio Overview' },
            { id: 'etl_pipeline' as ActiveModuleId, label: 'ETL Pipeline' },
            { id: 'database_arch' as ActiveModuleId, label: 'MySQL Warehouse' },
            { id: 'risk' as ActiveModuleId, label: 'Credit Risk' },
            { id: 'portfolio' as ActiveModuleId, label: 'Data Explorer' },
          ].map((link) => {
            const isTopActive = activeModule === link.id;
            return (
              <button
                key={link.id}
                onClick={() => setActiveModule(link.id)}
                className={`group relative px-4 py-6 hover:text-[#0F172A] transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  isTopActive ? 'text-[#1D4ED8] font-semibold' : ''
                }`}
              >
                <span>{link.label}</span>
                <span
                  aria-hidden="true"
                  className={`active-link-indicator absolute bottom-0 left-0 h-[2px] bg-[#1D4ED8] pointer-events-none ${
                    isTopActive
                      ? 'w-full opacity-100'
                      : 'w-0 opacity-0 group-hover:w-full group-hover:opacity-40'
                  }`}
                />
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 Primary Action Button (Start Guided Tour) */}
        <div className="flex items-center shrink-0">
          <button
            onClick={handleStartGuidedDemo}
            className="flex items-center gap-1.5 px-4 py-2.5 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E3A8A] rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Play className="w-3.5 h-3.5 fill-current" />
            <span>
              {isDemoActive
                ? `Guided Tour (Step ${demoStepIndex + 1}/9)`
                : 'Start Guided Tour'}
            </span>
          </button>
        </div>
      </header>

      {/* Main Workspace Container: Left Slide Navigation Sidebar + Analytical Viewport */}
      <div className="flex-1 flex flex-col lg:flex-row relative">
        {/* Left Slide Navigation Sidebar (Collapsible 288px/80px on Desktop + Slide Drawer on Mobile, Strict 16px/24px Grid) */}
        <aside
          className={`${
            isMobileSlideOpen
              ? 'fixed inset-y-0 left-0 z-40 w-72 shadow-xl overflow-y-auto'
              : 'hidden lg:flex'
          } ${
            isSidebarCollapsed ? 'lg:w-20 px-2 py-6' : 'lg:w-72 px-4 py-6'
          } bg-white border-b lg:border-b-0 lg:border-r border-slate-200 shrink-0 flex-col justify-between transition-all duration-200`}
        >
          <div className="space-y-6">
            {/* Centered Executive Abhishek Kadam Profile Lockup + Collapse Button */}
            <div className="relative pb-6 border-b border-slate-200">
              {/* Desktop Slide Collapse Toggle Button (Top-Right Corner of Lockup Area) */}
              <button
                onClick={() => setIsSidebarCollapsed((p) => !p)}
                title={
                  isSidebarCollapsed
                    ? 'Expand Left Slide Navigation'
                    : 'Collapse Left Slide Navigation'
                }
                className="hidden lg:flex absolute right-1 top-1 z-20 p-1.5 text-slate-400 hover:text-[#0F172A] hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
              >
                {isSidebarCollapsed ? (
                  <PanelLeftOpen className="w-4 h-4" />
                ) : (
                  <PanelLeftClose className="w-4 h-4" />
                )}
              </button>

              <button
                onClick={() => {
                  setActiveModule('profile');
                  setIsMobileSlideOpen(false);
                }}
                title="Abhishek Kadam — Data Engineering & Credit Risk Analytics Lead"
                className={`group relative overflow-hidden w-full flex flex-col items-center justify-center text-center ${
                  isSidebarCollapsed ? 'p-2 pt-7' : 'px-4 py-6'
                } rounded-xl border transition-colors cursor-pointer ${
                  activeModule === 'profile'
                    ? 'text-white border-[#0F172A]'
                    : 'bg-slate-50/70 border-slate-200/90 text-[#0F172A] hover:border-slate-300'
                }`}
              >
                {/* Smooth Width-Expand Background Layer */}
                <span
                  aria-hidden="true"
                  className={`nav-link-expand-bg absolute inset-y-0 left-0 rounded-xl pointer-events-none ${
                    activeModule === 'profile'
                      ? 'w-full opacity-100 bg-[#0F172A]'
                      : 'w-0 opacity-0 bg-slate-100 group-hover:w-full group-hover:opacity-100'
                  }`}
                />
                {/* Bottom Precision Width-Expand Active-Link Indicator */}
                <span
                  aria-hidden="true"
                  className={`active-link-indicator nav-link-expand-bar absolute bottom-0 left-0 h-[2.5px] bg-gradient-to-r from-[#1D4ED8] to-[#0D9488] pointer-events-none ${
                    activeModule === 'profile'
                      ? 'w-full opacity-100'
                      : 'w-0 opacity-0 group-hover:w-1/2 group-hover:opacity-60'
                  }`}
                />

                <div className="relative z-10 w-14 h-14 rounded-xl overflow-hidden bg-white text-[#0F172A] font-bold text-xs flex items-center justify-center shrink-0 border border-slate-300/80 mx-auto">
                  {!avatarImgError ? (
                    <img
                      src={LEAD_AVATAR_PATH}
                      alt="Abhishek Kadam"
                      referrerPolicy="no-referrer"
                      onError={() => setAvatarImgError(true)}
                      className="w-full h-full object-cover object-top"
                    />
                  ) : (
                    <span className="font-mono">AK</span>
                  )}
                </div>
                {!isSidebarCollapsed && (
                  <div className="relative z-10 mt-2.5 w-full">
                    <div className="text-sm font-bold truncate font-display">
                      Abhishek Kadam
                    </div>
                    <div
                      className={`text-[11px] truncate transition-colors mt-0.5 ${
                        activeModule === 'profile'
                          ? 'text-teal-300'
                          : 'text-slate-500'
                      }`}
                    >
                      Data Engineering &amp; Credit Risk Lead
                    </div>
                  </div>
                )}
              </button>
            </div>

            {/* Grouped Slide Navigation Tabs (24px group spacing, 16px horizontal padding alignment) */}
            <div className="space-y-6">
              {sidebarGroups.map((group) => (
                <div key={group.groupTitle}>
                  {!isSidebarCollapsed && (
                    <div className="text-[11px] font-semibold tracking-wider text-slate-400 px-4 mb-2">
                      {group.groupTitle}
                    </div>
                  )}
                  <div className="space-y-1">
                    {group.items.map((item) => {
                      const Icon = item.icon;
                      const isActive = activeModule === item.id;
                      return (
                        <button
                          key={item.id}
                          onClick={() => {
                            setActiveModule(item.id);
                            setIsMobileSlideOpen(false);
                          }}
                          title={item.label}
                          aria-current={isActive ? 'page' : undefined}
                          data-active={isActive ? 'true' : 'false'}
                          className={`group relative overflow-hidden w-full flex items-center ${
                            isSidebarCollapsed
                              ? 'justify-center px-2 py-3'
                              : 'justify-between px-4 py-3'
                          } text-xs rounded-lg transition-colors whitespace-nowrap cursor-pointer ${
                            isActive
                              ? 'text-white font-semibold'
                              : 'text-slate-700 font-medium hover:text-[#0F172A]'
                          }`}
                        >
                          {/* Smooth Width-Expand Active/Hover Background Fill */}
                          <span
                            aria-hidden="true"
                            className={`nav-link-expand-bg absolute inset-y-0 left-0 rounded-lg pointer-events-none ${
                              isActive
                                ? 'w-full opacity-100 bg-[#0F172A]'
                                : 'w-0 opacity-0 bg-slate-100/90 group-hover:w-full group-hover:opacity-100'
                            }`}
                          />

                          {/* Smooth Width-Expand Active-Link Indicator Bar */}
                          <span
                            aria-hidden="true"
                            className={`active-link-indicator nav-link-expand-bar absolute bottom-0 left-0 h-[2.5px] bg-gradient-to-r from-[#1D4ED8] to-[#0D9488] pointer-events-none ${
                              isActive
                                ? 'w-full opacity-100'
                                : 'w-0 opacity-0 group-hover:w-8 group-hover:opacity-50'
                            }`}
                          />

                          <span className="relative z-10 flex items-center gap-3 min-w-0">
                            <Icon
                              className={`w-4 h-4 shrink-0 transition-colors ${
                                isActive
                                  ? 'text-teal-400'
                                  : 'text-slate-500 group-hover:text-[#1D4ED8]'
                              }`}
                            />
                            {!isSidebarCollapsed && (
                              <span className="truncate">{item.label}</span>
                            )}
                          </span>
                          {!isSidebarCollapsed && item.counter && (
                            <span
                              className={`relative z-10 font-mono tabular-nums text-[11px] shrink-0 ml-2 transition-colors ${
                                isActive
                                  ? 'text-teal-300'
                                  : 'text-slate-400 group-hover:text-slate-600'
                              }`}
                            >
                              {item.counter}
                            </span>
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>

            {/* Unboxed Hairline-Divided Portfolio Ledger Summary (Aligned to 16px/24px Grid) */}
            {!isSidebarCollapsed && (
              <div className="pt-6 border-t border-slate-200 space-y-3 text-xs">
                <div className="px-4">
                  <div className="font-semibold text-[#0F172A] font-display">
                    Active Warehouse Ledger
                  </div>
                  <div className="text-[11px] text-slate-500 truncate mt-0.5">
                    {datasetLabel}
                  </div>
                </div>

                <div className="divide-y divide-slate-100 px-4 font-mono tabular-nums text-[11px]">
                  <div className="py-1.5 flex justify-between">
                    <span className="text-slate-500 font-sans">Facilities:</span>
                    <span className="font-semibold text-[#0F172A]">
                      {records.length.toLocaleString()}
                    </span>
                  </div>
                  <div className="py-1.5 flex justify-between">
                    <span className="text-slate-500 font-sans">Exposure:</span>
                    <span className="font-semibold text-[#0F172A]">
                      {formatCurrencyCompact(
                        kpis.totalOutstandingBalance,
                        currency
                      )}
                    </span>
                  </div>
                  <div className="py-1.5 flex justify-between">
                    <span className="text-slate-500 font-sans">Default Rate:</span>
                    <span className="font-semibold text-red-700">
                      {kpis.defaultRateByCount}%
                    </span>
                  </div>
                  <div className="py-1.5 flex justify-between">
                    <span className="text-slate-500 font-sans">Recovery Rate:</span>
                    <span className="font-semibold text-[#0D9488]">
                      {kpis.overallRecoveryRate}%
                    </span>
                  </div>
                </div>

                <div className="px-4 pt-1 flex flex-col gap-2">
                  <button
                    onClick={() => setIsCopilotOpen(true)}
                    className="w-full flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-semibold text-white bg-[#1D4ED8] hover:bg-[#1E3A8A] rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <Bot className="w-3.5 h-3.5" />
                    <span>Open AI Credit Assistant</span>
                  </button>
                  <button
                    onClick={handleResetDemoData}
                    className="w-full flex items-center justify-center gap-1.5 px-4 py-2 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Restore Baseline Data</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        </aside>

        {/* Mobile Backdrop when Left Slide Drawer is open */}
        {isMobileSlideOpen && (
          <div
            onClick={() => setIsMobileSlideOpen(false)}
            className="fixed inset-0 z-30 bg-slate-900/40 lg:hidden"
          />
        )}

        {/* Main Analytical Viewport */}
        <main className="flex-1 p-6 lg:p-8 max-w-[1440px] w-full mx-auto overflow-x-hidden space-y-6">
          {/* Workspace Utility Bar: Mobile Menu Button, Breadcrumb, Global Search, Dual Dataset Switcher, Export, Lead Profile */}
          <div className="bg-white border border-slate-200 rounded-xl px-5 py-3.5 flex flex-col md:flex-row md:items-center justify-between gap-3">
            {/* Mobile Drawer Trigger + Breadcrumb */}
            <div className="flex items-center gap-2 text-xs">
              <button
                onClick={() => setIsMobileSlideOpen((p) => !p)}
                className="lg:hidden p-1.5 text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100 cursor-pointer"
                aria-label="Toggle Left Slide Menu"
              >
                {isMobileSlideOpen ? (
                  <X className="w-4 h-4" />
                ) : (
                  <Menu className="w-4 h-4" />
                )}
              </button>
              <span className="font-semibold text-slate-400">CREDITVISION</span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="font-medium text-slate-500 whitespace-nowrap">
                {currentActiveItem.groupTitle}
              </span>
              <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
              <span className="font-bold text-[#1D4ED8] whitespace-nowrap">
                {currentActiveItem.label}
              </span>
            </div>

            {/* Global Search + Dual Dataset Switcher + Quick Export + Abhishek Kadam Profile Button */}
            <div className="flex flex-wrap items-center gap-2.5">
              {/* Global Search */}
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (globalSearchInput.trim()) {
                    handleNavigateWithFilter('portfolio', {
                      searchQuery: globalSearchInput.trim(),
                    });
                  }
                }}
                className="relative"
              >
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={globalSearchInput}
                  onChange={(e) => setGlobalSearchInput(e.target.value)}
                  placeholder="Search Loan / Borrower ID..."
                  className="pl-8 pr-3 py-1.5 text-xs bg-slate-50 border border-slate-200 rounded-lg w-48 focus:outline-none focus:border-[#1D4ED8]"
                />
              </form>

              {/* Dual Dataset Switcher (IN INR vs US USD) */}
              <div className="inline-flex items-center bg-slate-100 p-0.5 rounded-lg border border-slate-200 text-xs">
                <button
                  onClick={() => handleSwitchMarket('IN')}
                  className={`px-3 py-1 rounded-md font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    market === 'IN'
                      ? 'bg-[#0F172A] text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  India (INR ₹)
                </button>
                <button
                  onClick={() => handleSwitchMarket('US')}
                  className={`px-3 py-1 rounded-md font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                    market === 'US'
                      ? 'bg-[#0F172A] text-white'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  US (USD $)
                </button>
              </div>

              {/* Export Action */}
              <button
                onClick={handleQuickExportCSV}
                className="flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors whitespace-nowrap cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export CSV</span>
              </button>

              {/* Abhishek Kadam Lead Profile Button */}
              <button
                onClick={() => setActiveModule('profile')}
                className={`flex items-center gap-2 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-colors whitespace-nowrap cursor-pointer ${
                  activeModule === 'profile'
                    ? 'bg-[#0F172A] text-white border-[#0F172A]'
                    : 'bg-white text-slate-800 border-slate-200 hover:bg-slate-50'
                }`}
              >
                <div className="w-6 h-6 rounded overflow-hidden bg-white text-[#0F172A] text-[10px] font-bold flex items-center justify-center shrink-0 border border-slate-200">
                  {!avatarImgError ? (
                    <img
                      src={LEAD_AVATAR_PATH}
                      alt="Abhishek Kadam"
                      referrerPolicy="no-referrer"
                      onError={() => setAvatarImgError(true)}
                      className="w-full h-full object-cover object-top"
                    />
                  ) : (
                    <span>AK</span>
                  )}
                </div>
                <span>Abhishek Kadam</span>
              </button>
            </div>
          </div>

          {/* Page 1: Portfolio Overview */}
          {activeModule === 'dashboard' && (
            <ExecutiveDashboardView
              records={dashboardScopedRecords}
              kpis={dashboardKpis}
              segments={dashboardSegments}
              currency={currency}
              selectedRegion={dashboardRegion}
              onSelectRegion={setDashboardRegion}
              onNavigateWithFilter={handleNavigateWithFilter}
              onOpenCopilot={() => setIsCopilotOpen(true)}
            />
          )}

          {/* Data Engineering Module 1: ETL Pipeline Studio */}
          {activeModule === 'etl_pipeline' && (
            <ETLPipelineStudioView
              activeRecords={records}
              pipelineHistory={pipelineHistory}
              onCommitPipelineRun={handlePipelineCommitRun}
            />
          )}

          {/* Data Engineering Module 2: MySQL 3NF & Star-Schema Warehouse Architecture */}
          {activeModule === 'database_arch' && (
            <DatabaseArchitectureView
              records={records}
              pipelineHistory={pipelineHistory}
            />
          )}

          {/* Abhishek Kadam Lead Data Engineer & Risk Architect Profile */}
          {activeModule === 'profile' && (
            <AbhishekProfileView
              records={records}
              kpis={kpis}
              pipelineHistory={pipelineHistory}
              currency={currency}
              onNavigate={(mod) => setActiveModule(mod)}
            />
          )}

          {/* Page 2: Loan Analytics */}
          {activeModule === 'loan_analytics' && (
            <LoanAnalyticsView
              records={records}
              currency={currency}
              onNavigateWithFilter={handleNavigateWithFilter}
            />
          )}

          {/* Page 3: Loan Grade Analysis */}
          {activeModule === 'grade_analysis' && (
            <LoanGradePurposeView
              mode="grade"
              records={records}
              currency={currency}
              onNavigateWithFilter={handleNavigateWithFilter}
            />
          )}

          {/* Loan Purpose Analysis */}
          {activeModule === 'purpose_analysis' && (
            <LoanGradePurposeView
              mode="purpose"
              records={records}
              currency={currency}
              onNavigateWithFilter={handleNavigateWithFilter}
            />
          )}

          {/* Page 4: Borrower Segmentation */}
          {activeModule === 'segmentation' && (
            <CustomerSegmentationView
              segments={segments}
              records={records}
              currency={currency}
              onNavigateWithFilter={handleNavigateWithFilter}
            />
          )}

          {/* Page 5: Credit Risk Overview */}
          {activeModule === 'risk' && (
            <PortfolioRiskMonitoringView
              kpis={kpis}
              mlSummary={mlSummary}
              allRecords={records}
              currency={currency}
              onNavigateWithFilter={handleNavigateWithFilter}
              onSelectLoan={(loan) => setSelectedLoan(loan)}
            />
          )}

          {/* Page 6: Delinquency Analysis */}
          {activeModule === 'delinquency' && (
            <DelinquencyAnalysisView
              kpis={kpis}
              dpdBuckets={dpdBuckets}
              loanTypeBreakdown={loanTypeBreakdown}
              segments={segments}
              allRecords={records}
              currency={currency}
              onNavigateWithFilter={handleNavigateWithFilter}
              onSelectLoan={(loan) => setSelectedLoan(loan)}
            />
          )}

          {/* Page 7: Repayment & Payment Analytics */}
          {activeModule === 'repayment' && (
            <RepaymentRecoveryView
              mode="repayment"
              records={records}
              kpis={kpis}
              currency={currency}
              onNavigateWithFilter={handleNavigateWithFilter}
              onSelectLoan={(loan) => setSelectedLoan(loan)}
            />
          )}

          {/* Page 8: Recovery Analytics */}
          {activeModule === 'recovery' && (
            <RepaymentRecoveryView
              mode="recovery"
              records={records}
              kpis={kpis}
              currency={currency}
              onNavigateWithFilter={handleNavigateWithFilter}
              onSelectLoan={(loan) => setSelectedLoan(loan)}
            />
          )}

          {/* Page 9: Data Explorer */}
          {activeModule === 'portfolio' && (
            <LoanPortfolioView
              allRecords={records}
              filteredRecords={filteredRecords}
              filters={filters}
              currency={currency}
              onUpdateFilters={(patch) =>
                setFilters((prev) => ({ ...prev, ...patch }))
              }
              onResetFilters={() => setFilters(DEFAULT_FILTER_STATE)}
              onSelectLoan={(loan) => setSelectedLoan(loan)}
            />
          )}

          {/* Page 10: Data Quality & Schema Audit */}
          {activeModule === 'data' && (
            <DataManagementView
              activeRecords={records}
              currency={currency}
              onLoadNewPortfolio={handleLoadNewPortfolio}
              onResetToSyntheticDemo={handleResetDemoData}
            />
          )}

          {/* Page 11: Analytics Reports */}
          {activeModule === 'reports' && (
            <AnalyticsReportsView records={records} currency={currency} />
          )}

          {/* Page 12: AI Credit Analytics Assistant */}
          {activeModule === 'insights' && (
            <AIBusinessInsightsView
              report={aiReport}
              records={records}
              currency={currency}
              isGenerating={isGeneratingInsights}
              generationNotice={insightsNotice}
              onGenerateGeminiReport={handleGenerateGeminiInsights}
              onUpdateInsight={handleUpdateInsight}
              onApproveAll={handleApproveAllInsights}
              onNavigateWithFilter={handleNavigateWithFilter}
            />
          )}

          {/* Administration: Settings & Documentation */}
          {activeModule === 'settings' && (
            <SettingsDocumentationView
              records={records}
              market={market}
              currency={currency}
              onSwitchMarket={handleSwitchMarket}
              onResetDemoData={handleResetDemoData}
            />
          )}
        </main>
      </div>

      {/* Slide-Over Loan Record Inspection Drawer */}
      <LoanDetailDrawer
        loan={selectedLoan}
        currency={currency}
        onClose={() => setSelectedLoan(null)}
        onFilterBySegment={(segment) =>
          handleNavigateWithFilter('portfolio', { customerSegment: segment })
        }
      />

      {/* Interactive AI Credit Analytics Assistant Chatbot */}
      <AIChatbotCopilot
        isOpen={isCopilotOpen}
        onToggleOpen={() => setIsCopilotOpen((p) => !p)}
        records={records}
        currency={currency}
        onExecuteAction={(module, filterPatch) => {
          handleNavigateWithFilter(module, filterPatch);
        }}
      />

      {/* Interactive Recruiter Guided Demo Narrator Overlay */}
      <GuidedDemoOverlay
        isActive={isDemoActive}
        currentStepIndex={demoStepIndex}
        steps={guidedDemoSteps}
        isAutoPlaying={isDemoAutoPlaying}
        secondsRemaining={demoSecondsRemaining}
        onToggleAutoPlay={() => setIsDemoAutoPlaying((p) => !p)}
        onNextStep={handleNextDemoStep}
        onPrevStep={handlePrevDemoStep}
        onSelectStep={handleSelectDemoStep}
        onResetDemoData={handleResetDemoData}
        onExploreManually={() => {
          setIsDemoActive(false);
          setIsDemoAutoPlaying(false);
        }}
      />
    </div>
  );
}
