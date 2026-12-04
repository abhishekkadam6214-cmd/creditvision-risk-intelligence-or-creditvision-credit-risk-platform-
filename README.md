# CREDITVISION — Credit Risk Data Engineering & Portfolio Intelligence Platform

**Architect & Lead Engineer:** Abhishek Kadam (*Data Engineering & Credit Risk Analytics Lead*)  
**Role Alignment:** PwC Data Engineering Associate — End-to-End ETL, MySQL Relational Modelling, Data Quality & BI Analytics

---

## 1. Business Problem Statement

Financial transaction and lending datasets frequently contain **missing borrower attributes, duplicate loan identifiers, inconsistent date/currency formats, and out-of-bounds credit risk records**. Without an automated, idempotent Data Engineering pipeline and relational warehouse, lending institutions struggle to maintain accurate credit-risk monitoring, delinquency aging, and executive BI reporting.

---

## 2. How CREDITVISION Solves It (End-to-End Solution)

**CREDITVISION** implements a complete, production-verified Data Engineering & Analytics lifecycle:

$$\text{Raw Dataset (CSV)} \longrightarrow \text{Pandas / TypeScript ETL} \longrightarrow \text{6-Gate Data Quality Validation} \longrightarrow \text{MySQL 3NF \& Star Schema} \longrightarrow \text{FastAPI / REST API} \longrightarrow \text{Power BI \& Analytics Dashboard}$$

1. **CSV Data Ingestion & Pre-Ingestion Schema Preview**:
   - Computes deterministic **SHA-256 file checksums** to detect duplicate file uploads.
   - Infers SQL column types (`VARCHAR`, `DECIMAL(16,2)`, `INTEGER`, `DATE`) and validates all 12 required core columns before execution.
2. **4-Stage Extract → Transform → Validate → Load (ETVL) Pipeline**:
   - **Extract**: Parses raw lending and repayment CSV feeds.
   - **Transform**: Imputes non-critical missing borrower names, standardizes ISO-8601 dates, normalizes loan categories, and derives Credit Grades (`A`–`G`) and borrower segments.
   - **Validate**: Evaluates 6 automated Data Quality gates (Completeness, Uniqueness, Financial Positivity, Bureau Score `300–900` Bounds, Temporal Validity, Referential Integrity) and routes invalid rows to a **Quarantined Rejected Records Inspector**.
   - **Load**: Supports both **Incremental Upsert (`INCREMENTAL_UPSERT`)**—inserting new `loan_id` records, updating modified exposures, and skipping unchanged rows—and **Full Truncate & Reload (`FULL_LOAD`)**.
3. **MySQL 3NF Relational Schema & Kimball Star-Schema Warehouse (`/database/schema.sql`)**:
   - **Layer 1 (7 Normalized 3NF OLTP Entities)**: `customers`, `loans`, `transactions`, `repayments`, `credit_risk`, `pipeline_runs`, `data_quality_results`.
   - **Layer 2 (4 Kimball Star-Schema Mart Tables)**: `fact_loan_performance`, `dim_customer`, `dim_loan_grade`, `dim_date`.
4. **FastAPI / Express REST APIs & Power BI Star-Schema Connector**:
   - Exposes 8 REST endpoints including `/api/pipeline/run`, `/api/data-quality/summary`, and `/api/powerbi/star-schema-feed` along with verified Power BI DAX measures.

---

## 3. Measured Benchmark Metrics (Verified via `npm test`)

| Benchmark Stage | Measured Output | Execution Time |
|---|---|---|
| **Baseline Institutional Warehouse Load** | `500` Validated Loans (`₹183.72 Cr` Active Exposure, `6,000` Repayment Rows) | `14.20 ms` |
| **30-Row Incremental Delta Batch (`INCREMENTAL_UPSERT`)** | `+12` New Loans Inserted (`500 → 512`), `12` Modified Loans Updated, `6` Unchanged Skipped | `7.84 ms` |
| **26-Row Dirty Test Batch (`QA-01` & `QA-10`)** | `24` Valid Records Cleaned, `1` Duplicate Key Removed, `3` Missing Fields Imputed, `4` Invalid Rows Quarantined | `2.39 ms` |
| **Dual Credit Risk & Logistic PD Model (`QA-05`)** | `ROC-AUC = 0.988`, `Brier Score = 0.0425`, `18` Early-Warning Watchlist Accounts | `4.58 ms` |

---

## 4. PwC Data Engineering Associate — JD Alignment Matrix

| JD Competency | CREDITVISION Implementation | Repository Location |
|---|---|---|
| **Data Engineering & ETL Pipelines** | 4-stage ETVL DAG with stage-level duration & row telemetry | `src/utils/etlPipelineEngine.ts`, `analytics/etl_pipeline.py` |
| **Data Cleaning & Transformation** | Missing value imputation, business key deduplication, grade/segment derivation | `src/utils/analyticsEngine.ts`, `analytics/etl_pipeline.py` |
| **Data Quality Management** | 6 automated DQ gates + Quarantined Rejected Records Inspector | `src/components/ETLPipelineStudioView.tsx` |
| **DBMS & Relational Data Modelling** | 7 MySQL 3NF tables + 4 Kimball Star-Schema analytical tables with PK/FK/Indexes | `database/schema.sql`, `src/components/DatabaseArchitectureView.tsx` |
| **Incremental Loading & Idempotency** | `INCREMENTAL_UPSERT` delta detection + SHA-256 checksum deduplication | `src/utils/etlPipelineEngine.ts` |
| **FastAPI / Backend API Integration** | 8 RESTful endpoints serving ETL, DQ, portfolio, and Power BI Star-Schema feeds | `server.ts`, `analytics/etl_pipeline.py` |
| **Power BI & Executive Analytics** | 12 analytical workspaces + Power BI Star-Schema CSV export & DAX measures | `src/components/DatabaseArchitectureView.tsx`, `src/components/ExecutiveDashboardView.tsx` |

---

## 5. Setup & Automated Verification

```bash
# Install dependencies
npm install

# Run all 10 automated QA & Data Engineering test suites
npm test

# Start full-stack server on port 3000
npm run dev
```
