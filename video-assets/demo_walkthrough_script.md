# Video B — Live Product Demo Script (60–90 Seconds)

**Title**: CreditVision AI — End-to-End Live Analytical Walkthrough
**Target Duration**: 80 Seconds
**Resolution / Aspect Ratio**: 1920x1080 (16:9), 60 fps Screen Capture
**Note**: No pre-rendered MP4 is claimed; follow these exact timings and screen-recording steps against the live running application at `http://localhost:3000`.

---

## 0:00 – 0:12 | Step 1: Launch Executive Dashboard & Review Portfolio KPIs

- **Screen Action**:
  - Start on the **Executive Dashboard** with the 500 synthetic loan records loaded. Point the cursor across the top KPI strip: Total Loans (`500`), Total Principal, Outstanding Balance, Overall Repayment Rate, Delinquent Accounts (`30+ DPD`), and Portfolio-at-Risk (`PAR30`).
  - Or click **Start Guided Demo** in the top-right header to activate the interactive narrator overlay.
- **Narration**:
  - "Welcome to the live product walkthrough of CreditVision AI. On launch, the system loads 500 synthetic loan records and computes live portfolio KPIs—tracking total exposure, cumulative repayment rate, overdue balances, and Portfolio-at-Risk."

---

## 0:12 – 0:25 | Step 2: Explore Delinquency Trends & DPD Aging Buckets

- **Screen Action**:
  - Click **Delinquency Analysis** in the left navigation bar.
  - Hover over the **Days Past Due (DPD) Aging Distribution** chart and the **12-Month Scheduled vs. Collected Trend** chart.
- **Narration**:
  - "Navigating to Delinquency Analysis, we inspect accounts across Days Past Due buckets—separating performing loans and 1-to-29 day grace period accounts from 30, 60, and 90-plus day serious delinquencies, alongside monthly collection velocity."

---

## 0:25 – 0:38 | Step 3: Identify a Higher-Risk Customer Segment

- **Screen Action**:
  - Inspect the **Delinquency Concentration by Customer Segment** table or switch to **Customer Segmentation**.
  - Highlight **Subprime & Distressed Watchlist** and **High-Utilization Leveraged**, which contribute the largest share of overdue balances despite representing a smaller fraction of total loan count.
- **Narration**:
  - "Comparing customer segments reveals a clear concentration: the Subprime Watchlist and High-Utilization Leveraged segments drive the majority of overdue balances due to elevated debt-to-income ratios above 41 percent and high credit utilization."

---

## 0:38 – 0:52 | Step 4: Drill Down into Underlying Loan Records & Repayment History

- **Screen Action**:
  - Click the **Drill Down to Delinquent Loans** button on the highest-risk segment.
  - The app automatically transitions to the **Loan Portfolio** ledger filtered to those exact delinquent records.
  - Click the top loan row to slide open the **Loan Record Detail Drawer**, inspecting its 12-month installment history, DTI, collateral coverage, and risk triggers.
- **Narration**:
  - "With one click, we drill down from the segment aggregate directly into the underlying loan ledger. Opening an individual facility reveals its 12-month repayment timeline, missed installments, borrower DTI profile, and exact risk triggers."

---

## 0:52 – 1:06 | Step 5: Review Rule-Based vs. Logistic Credit Scoring Indicators

- **Screen Action**:
  - Close the drawer and click **Portfolio Risk Monitoring**.
  - Show the documented mathematical formulas for **Rule-Based Risk Categorization** alongside the **Calibrated 5-Factor Logistic Credit Scoring Model** (showing ROC-AUC, Brier Score, feature weights, and the Early-Warning Model Divergence watchlist).
- **Narration**:
  - "In Portfolio Risk Monitoring, CreditVision AI transparently separates deterministic rule-based risk categories from our five-factor logistic regression credit scoring model—highlighting early-warning accounts where high leverage predicts default risk even before 30 days past due."

---

## 1:06 – 1:20 | Step 6: Generate, Review, and Export an AI Analyst Report

- **Screen Action**:
  - Click **AI Business Insights** in the sidebar.
  - Click **Generate AI Analyst Report (Gemini)** to compute fresh server-side insights from the live portfolio metrics.
  - Click **Approve for Export** on an insight card after verifying its linked metrics, then click **Export Approved Report (Markdown)**.
- **Narration**:
  - "Finally, in AI Business Insights, we generate an executive risk report via our server-side Gemini endpoint. Every finding links directly to supporting portfolio metrics, allows human analyst editing and sign-off, and exports cleanly for credit committee review."
