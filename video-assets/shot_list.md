# CreditVision AI — Production Shot List & Screen-Recording Instructions

## 1. Pre-Recording Setup Instructions

1. Start the application server (`npm run dev` on port `3000`).
2. Set browser viewport to **1440 x 900** (or **1920 x 1080** at 100% zoom) in crisp light mode.
3. Click **Reset Demo Data** in the top bar or Data Management module to ensure the deterministic 500-loan synthetic dataset (`Seed: 20261102`) is active.
4. Use OBS Studio, QuickTime, or Chrome Recorder at 60 FPS. No pre-rendered MP4 is bundled in the repository.

---

## 2. Detailed Shot List — Video A (Problem & Solution, 45–60s)

- **Shot A-01 (`00:00 – 00:05`)**: Wide capture of **Loan Portfolio** table (`500` records). Slowly scroll down 15 rows to show variations in loan types, amounts, and DPD status.
- **Shot A-02 (`00:05 – 00:10`)**: Zoom 115% on the filter bar and overdue balance column showing multiple `Delinquent (60-89 DPD)` and `Default (90+ DPD)` records.
- **Shot A-03 (`00:10 – 00:20`)**: Cut to **Delinquency Analysis**. Pan across the **Days Past Due (DPD) Aging Buckets** chart and the **12-Month Collection Trend** visualization.
- **Shot A-04 (`00:20 – 00:32`)**: Cut to **Executive Dashboard**. Highlight the 6 primary KPI cards and the **Portfolio Risk Distribution** breakdown.
- **Shot A-05 (`00:32 – 00:45`)**: Cut to **Customer Segmentation** (showing documented rule definitions), then switch to **Portfolio Risk Monitoring** (showing Rule-Based vs. Logistic Credit Scoring Model ROC-AUC and feature weights).
- **Shot A-06 (`00:45 – 00:55`)**: Cut to **AI Business Insights**. Show a generated insight card with its supporting metrics, click **Inspect Supporting Loans**, and show the **Approve & Export** workflow.

---

## 3. Detailed Shot List — Video B (Live Product Demo, 60–90s)

- **Shot B-01 (`00:00 – 00:12`)**: Click **Start Guided Demo** in the top-right header. The **Guided Demo Narrator Overlay** appears at Step 1 & Step 2 on the **Executive Dashboard**, highlighting Total Principal, Outstanding Balance, Repayment Rate, and PAR30.
- **Shot B-02 (`00:12 – 00:25`)**: Click **Next Step** (or allow Auto-Play) to transition to **Delinquency Analysis** (Step 3). Hover over the DPD distribution bars and loan type delinquency matrix.
- **Shot B-03 (`00:25 – 00:38`)**: Advance to Step 4 (**Identify Higher-Risk Segment**). Focus on *Subprime & Distressed Watchlist* and *High-Utilization Leveraged* overdue shares.
- **Shot B-04 (`00:38 – 00:52`)**: Advance to Step 5 & Step 6 (**Open Underlying Loan Records & Inspect Repayment Trends**). The app filters the **Loan Portfolio** to the high-risk segment and opens the **Loan Record Detail Drawer** displaying the 12-month installment history.
- **Shot B-05 (`00:52 – 01:06`)**: Advance to Step 7 (**Portfolio Risk Indicators & Calculation Rules**). Inspect the deterministic scoring rubric alongside the 5-factor Logistic Credit Scoring model evaluation metrics.
- **Shot B-06 (`01:06 – 01:20`)**: Advance to Step 8 & Step 9 (**Generate AI Business Insights & Export**). Click **Generate AI Insights via Gemini**, toggle **Approve** on an insight card, and click **Export Executive Report (Markdown)** and **Download Cleaned CSV**.
