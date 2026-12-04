export interface VideoAssetDocument {
  id: string;
  fileName: string;
  path: string;
  title: string;
  durationBadge: string;
  description: string;
  content: string;
}

export const VIDEO_PACKAGE_DOCUMENTS: VideoAssetDocument[] = [
  {
    id: 'video-a',
    fileName: 'problem_solution_script.md',
    path: '/video-assets/problem_solution_script.md',
    title: 'Video A — Problem & Solution Script',
    durationBadge: '45–60 sec',
    description:
      'Timed 4-segment script covering portfolio scale challenges, delinquency roll-rate risk, CreditVision AI modules, and auditable AI decision support.',
    content: `# Video A — Problem and Solution Script (45–60 Seconds)

## Segment 1: The Challenge of Large Loan Portfolios (0:00 – 0:10)
- **Visual**: Open on CreditVision AI Loan Portfolio view (500 synthetic facilities across SME, CRE, Auto, Personal, and Equipment Lease).
- **Narration**: "Financial institutions manage thousands of active loans across commercial, SME, and consumer credit lines—making it difficult to spot emerging repayment stress through manual spreadsheets alone."

## Segment 2: Why Overdue Payments & Repayment Patterns Matter (0:10 – 0:20)
- **Visual**: Transition to Delinquency Analysis showing Days Past Due (DPD) aging buckets and the 12-month Scheduled vs. Collected trend chart.
- **Narration**: "When early overdue installments and subtle shifts in repayment velocity go unnoticed, grace-period arrears rapidly compound into severe 90-day defaults and concentrated balance-sheet losses."

## Segment 3: CreditVision AI — Monitoring, Segmentation & Delinquency Analysis (0:20 – 0:45)
- **Visual**: Show Executive Dashboard KPIs -> Customer Segmentation rules -> Portfolio Risk Monitoring comparing Rule-Based Risk Tiers with the 5-Factor Logistic Credit Scoring Model.
- **Narration**: "CreditVision AI solves this with an integrated credit risk analytics platform. It continuously calculates portfolio health KPIs, partitions borrowers using transparent segmentation rules, and pairs deterministic compliance risk tiers with a calibrated five-factor logistic credit scoring model to flag vulnerable accounts before default."

## Segment 4: Evidence-Based AI Insights for Decision Support (0:45 – 0:55)
- **Visual**: Open AI Business Insights showing metric-linked findings, one-click ledger drill-down, and human analyst approval before export.
- **Narration**: "Finally, CreditVision AI synthesizes calculated metrics into evidence-linked business insights—complete with one-click ledger drill-down and human analyst review—turning raw loan data into timely, auditable credit decisions."`,
  },
  {
    id: 'video-b',
    fileName: 'demo_walkthrough_script.md',
    path: '/video-assets/demo_walkthrough_script.md',
    title: 'Video B — Live Product Demo Script',
    durationBadge: '60–90 sec',
    description:
      'Step-by-step live walkthrough script following the exact 6-stage analyst workflow from Executive Dashboard to AI Report Export.',
    content: `# Video B — Live Product Demo Script (60–90 Seconds)

## 0:00 – 0:12 | 1. Open Portfolio Dashboard
- **Action**: Launch Executive Dashboard with 500 synthetic records; click Start Guided Demo.
- **Narration**: "Welcome to the live product walkthrough of CreditVision AI. On launch, the system loads 500 synthetic loan records and computes live portfolio KPIs—tracking total exposure, cumulative repayment rate, overdue balances, and Portfolio-at-Risk."

## 0:12 – 0:25 | 2. Explore Delinquency Trends
- **Action**: Navigate to Delinquency Analysis; inspect DPD aging distribution and 12-month collection velocity.
- **Narration**: "Navigating to Delinquency Analysis, we inspect accounts across Days Past Due buckets—separating performing loans and 1-to-29 day grace period accounts from 30, 60, and 90-plus day serious delinquencies, alongside monthly collection velocity."

## 0:25 – 0:38 | 3. Identify a Higher-Risk Segment
- **Action**: Inspect Delinquency by Customer Segment; highlight Subprime & Distressed Watchlist and High-Utilization Leveraged.
- **Narration**: "Comparing customer segments reveals a clear concentration: the Subprime Watchlist and High-Utilization Leveraged segments drive the majority of overdue balances due to elevated debt-to-income ratios above 41 percent and high credit utilization."

## 0:38 – 0:52 | 4. Drill Down into Loan Records
- **Action**: Click Drill Down to Delinquent Loans; open top record in the Loan Record Detail Drawer to inspect 12-month repayment history.
- **Narration**: "With one click, we drill down from the segment aggregate directly into the underlying loan ledger. Opening an individual facility reveals its 12-month repayment timeline, missed installments, borrower DTI profile, and exact risk triggers."

## 0:52 – 1:06 | 5. Review Risk Indicators
- **Action**: Open Portfolio Risk Monitoring; compare Rule-Based Risk Categories against the 5-Factor Logistic Credit Scoring Model (ROC-AUC, Brier Score, Early-Warning Divergence).
- **Narration**: "In Portfolio Risk Monitoring, CreditVision AI transparently separates deterministic rule-based risk categories from our five-factor logistic regression credit scoring model—highlighting early-warning accounts where high leverage predicts default risk even before 30 days past due."

## 1:06 – 1:20 | 6. Generate and Export AI Analyst Report
- **Action**: Open AI Business Insights; click Generate AI Report, approve findings, and export Markdown report.
- **Narration**: "Finally, in AI Business Insights, we generate an executive risk report via our server-side Gemini endpoint. Every finding links directly to supporting portfolio metrics, allows human analyst editing and sign-off, and exports cleanly for credit committee review."`,
  },
  {
    id: 'storyboard',
    fileName: 'storyboard.md',
    path: '/video-assets/storyboard.md',
    title: 'Production Storyboard (Scenes A1–A5 & B1–B6)',
    durationBadge: '11 Scenes',
    description:
      'Visual composition, cursor choreography, audio sync, and lower-third callout specifications for both videos.',
    content: `# Visual Storyboard — Video A & Video B

| Scene | Timecode | Module / UI View | Cursor & Interaction | Lower-Third Callout |
| :--- | :--- | :--- | :--- | :--- |
| A1 | 00:00–00:10 | Loan Portfolio Ledger | Scroll 500 multi-product records | PROBLEM: Manual Portfolio Monitoring at Scale |
| A2 | 00:10–00:20 | Delinquency Analysis | Hover DPD buckets & collection trend | IMPACT: Early Arrears Compound into Default Losses |
| A3 | 00:20–00:33 | Dashboard & Segmentation | Show KPIs & 5 documented segment rules | SOLUTION: Automated KPIs & Transparent Segmentation |
| A4 | 00:33–00:45 | Portfolio Risk Monitoring | Compare Rule Tiers vs Logistic PD Model | DUAL RISK ENGINE: Rules + Logistic Credit Scoring |
| A5 | 00:45–00:55 | AI Business Insights | Click Approve & Export Report | DECISION SUPPORT: Auditable AI Analyst Reports |
| B1 | 00:00–00:12 | Executive Dashboard | Click Start Guided Demo | STEP 1: Executive Portfolio Health KPIs |
| B2 | 00:12–00:25 | Delinquency Analysis | Inspect 30-59, 60-89, 90+ DPD buckets | STEP 2: Delinquency Aging & Trend Analysis |
| B3 | 00:25–00:38 | Customer Segmentation | Highlight high-overdue segments | STEP 3: Segment Exposure & Overdue Concentration |
| B4 | 00:38–00:52 | Loan Portfolio Drawer | Drill down & open 12-mo ledger drawer | STEP 4: Ledger Drill-Down & Repayment History |
| B5 | 00:52–01:06 | Portfolio Risk Monitoring | Inspect ROC-AUC & Model Divergence | STEP 5: Rule-Based Tiers vs. Logistic PD Model |
| B6 | 01:06–01:20 | AI Insights & Export | Generate via Gemini, Approve, Export | STEP 6: AI Analyst Report & Dataset Export |`,
  },
  {
    id: 'voiceover',
    fileName: 'voiceover.md',
    path: '/video-assets/voiceover.md',
    title: 'Voiceover Narration Script',
    durationBadge: '145 WPM',
    description: 'Clean teleprompter-ready narration text with phonetic pacing and timestamp markers.',
    content: `# Voiceover Narration Script

## Video A (0:00 – 0:55)
[00:00–00:10] Financial institutions manage thousands of active loans across commercial, SME, and consumer credit lines—making it difficult to spot emerging repayment stress through manual spreadsheets alone.
[00:10–00:20] When early overdue installments and subtle shifts in repayment velocity go unnoticed, grace-period arrears rapidly compound into severe ninety-day defaults and concentrated balance-sheet losses.
[00:20–00:45] CreditVision AI solves this with an integrated credit risk analytics platform. It continuously calculates portfolio health KPIs, partitions borrowers using transparent segmentation rules, and pairs deterministic compliance risk tiers with a calibrated five-factor logistic credit scoring model to flag vulnerable accounts before default.
[00:45–00:55] Finally, CreditVision AI synthesizes calculated metrics into evidence-linked business insights—complete with one-click ledger drill-down and human analyst review—turning raw loan data into timely, auditable credit decisions.

## Video B (0:00 – 01:20)
[00:00–00:12] Welcome to the live product walkthrough of CreditVision AI. On launch, the system loads five hundred synthetic loan records and computes live portfolio KPIs—tracking total exposure, cumulative repayment rate, overdue balances, and Portfolio-at-Risk.
[00:12–00:25] Navigating to Delinquency Analysis, we inspect accounts across Days Past Due buckets—separating performing loans and one-to-twenty-nine day grace period accounts from thirty, sixty, and ninety-plus day serious delinquencies, alongside monthly collection velocity.
[00:25–00:38] Comparing customer segments reveals a clear concentration: the Subprime Watchlist and High-Utilization Leveraged segments drive the majority of overdue balances due to elevated debt-to-income ratios above forty-one percent and high credit utilization.
[00:38–00:52] With one click, we drill down from the segment aggregate directly into the underlying loan ledger. Opening an individual facility reveals its twelve-month repayment timeline, missed installments, borrower DTI profile, and exact risk triggers.
[00:52–01:06] In Portfolio Risk Monitoring, CreditVision AI transparently separates deterministic rule-based risk categories from our five-factor logistic regression credit scoring model—highlighting early-warning accounts where high leverage predicts default risk even before thirty days past due.
[01:06–01:20] Finally, in AI Business Insights, we generate an executive risk report via our server-side Gemini endpoint. Every finding links directly to supporting portfolio metrics, allows human analyst editing and sign-off, and exports cleanly for credit committee review.`,
  },
  {
    id: 'captions',
    fileName: 'captions.srt',
    path: '/video-assets/captions.srt',
    title: 'SubRip Closed Captions (.srt)',
    durationBadge: 'SRT Format',
    description: 'Standard SubRip subtitle track synchronized to Video A and Video B narration.',
    content: `1
00:00:00,000 --> 00:00:05,200
Financial institutions manage thousands of active loans
across commercial, SME, and consumer credit lines—

2
00:00:05,200 --> 00:00:10,000
making it difficult to spot emerging repayment stress
through manual spreadsheets alone.

3
00:00:10,000 --> 00:00:15,000
When early overdue installments and subtle shifts
in repayment velocity go unnoticed,

4
00:00:15,000 --> 00:00:20,000
grace-period arrears rapidly compound into severe
90-day defaults and concentrated balance-sheet losses.

5
00:00:20,000 --> 00:00:27,500
CreditVision AI solves this with an integrated
credit risk analytics and portfolio monitoring platform.

6
00:00:27,500 --> 00:00:36,000
It continuously calculates portfolio KPIs and partitions
borrowers using transparent, documented segmentation rules.

7
00:00:36,000 --> 00:00:45,000
It pairs deterministic rule-based risk tiers with a calibrated
5-factor logistic credit scoring model to flag early risk.

8
00:00:45,000 --> 00:00:55,000
And it generates evidence-linked AI insights with one-click
ledger drill-down and human review before export.`,
  },
  {
    id: 'shot-list',
    fileName: 'shot_list.md',
    path: '/video-assets/shot_list.md',
    title: 'Shot List & Recording Instructions',
    durationBadge: '12 Shots',
    description: 'Exact camera/screen-capture setup, viewport resolution, and shot-by-shot recording checklist.',
    content: `# Production Shot List & Screen-Recording Instructions

1. Start application at http://localhost:3000 (1440x900 or 1920x1080 @ 60fps).
2. Ensure Reset Demo Data has been clicked so the deterministic 500-loan seed (20261102) is loaded.
3. Record Shots A-01 through A-06 for Video A (55s) and Shots B-01 through B-06 for Video B (80s) using the built-in Start Guided Demo controller.`,
  },
];
