-- =============================================================================
-- CREDITVISION — Institutional Credit Risk & Data Engineering Warehouse Schema
-- Architect: Abhishek Kadam (Data Engineering & Credit Risk Analytics Lead)
-- Compatible with MySQL 8.0+ / PostgreSQL 15+
-- Architecture:
--   Layer 1: 3NF Operational Relational Store (7 Tables)
--   Layer 2: Kimball Dimensional Star-Schema Mart (4 Tables)
-- =============================================================================

-- -----------------------------------------------------------------------------
-- LAYER 1: 3NF OPERATIONAL RELATIONAL SCHEMA (OLTP & ETL METADATA)
-- -----------------------------------------------------------------------------

-- 1. Customers Master Entity
CREATE TABLE IF NOT EXISTS customers (
    customer_id VARCHAR(32) PRIMARY KEY,
    anonymized_borrower_id VARCHAR(32) NOT NULL UNIQUE,
    borrower_name VARCHAR(160) NOT NULL,
    customer_segment VARCHAR(64) NOT NULL,
    segment_rule_reason VARCHAR(255) NOT NULL,
    credit_score INTEGER NOT NULL CHECK (credit_score BETWEEN 300 AND 900),
    debt_to_income DECIMAL(5, 2) NOT NULL CHECK (debt_to_income BETWEEN 0 AND 100),
    annual_income DECIMAL(16, 2) NOT NULL CHECK (annual_income >= 0),
    employment_length VARCHAR(32) NOT NULL,
    home_ownership VARCHAR(16) NOT NULL,
    previous_default BOOLEAN NOT NULL DEFAULT FALSE,
    region VARCHAR(64) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_customers_segment_region (customer_segment, region),
    INDEX idx_customers_credit_score (credit_score)
);

-- 2. Loans Facility Ledger
CREATE TABLE IF NOT EXISTS loans (
    loan_id VARCHAR(32) PRIMARY KEY,
    customer_id VARCHAR(32) NOT NULL,
    anonymized_borrower_id VARCHAR(32) NOT NULL,
    loan_type VARCHAR(64) NOT NULL,
    loan_grade CHAR(1) NOT NULL CHECK (loan_grade IN ('A', 'B', 'C', 'D', 'E', 'F', 'G')),
    origination_date DATE NOT NULL,
    principal_amount DECIMAL(16, 2) NOT NULL CHECK (principal_amount > 0),
    interest_rate DECIMAL(5, 2) NOT NULL CHECK (interest_rate > 0),
    tenure_months INTEGER NOT NULL CHECK (tenure_months > 0),
    months_elapsed INTEGER NOT NULL CHECK (months_elapsed >= 0),
    monthly_installment DECIMAL(16, 2) NOT NULL,
    total_scheduled_to_date DECIMAL(16, 2) NOT NULL,
    total_repaid_amount DECIMAL(16, 2) NOT NULL,
    outstanding_balance DECIMAL(16, 2) NOT NULL CHECK (outstanding_balance >= 0),
    overdue_amount DECIMAL(16, 2) NOT NULL CHECK (overdue_amount >= 0),
    days_past_due INTEGER NOT NULL CHECK (days_past_due >= 0),
    loan_status VARCHAR(64) NOT NULL,
    default_indicator SMALLINT NOT NULL CHECK (default_indicator IN (0, 1)),
    collateral_coverage_ratio DECIMAL(5, 2) NOT NULL,
    payment_utilization_ratio DECIMAL(5, 2) NOT NULL,
    eligible_recovery_balance DECIMAL(16, 2) NOT NULL DEFAULT 0,
    recovery_amount DECIMAL(16, 2) NOT NULL DEFAULT 0,
    collection_recovery_fee DECIMAL(16, 2) NOT NULL DEFAULT 0,
    recovery_rate DECIMAL(5, 2) NOT NULL DEFAULT 0,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_loans_customer FOREIGN KEY (customer_id) REFERENCES customers(customer_id),
    INDEX idx_loans_grade_status (loan_grade, loan_status),
    INDEX idx_loans_dpd_default (days_past_due, default_indicator),
    INDEX idx_loans_origination (origination_date)
);

-- 3. Transactions Ledger (Disbursements, Principal/Interest Debits, Recovery Credits)
CREATE TABLE IF NOT EXISTS transactions (
    transaction_id VARCHAR(40) PRIMARY KEY,
    loan_id VARCHAR(32) NOT NULL,
    customer_id VARCHAR(32) NOT NULL,
    transaction_date DATE NOT NULL,
    transaction_type VARCHAR(32) NOT NULL CHECK (transaction_type IN ('DISBURSEMENT', 'INSTALLMENT_PAYMENT', 'LATE_FEE', 'RECOVERY_CREDIT')),
    transaction_amount DECIMAL(16, 2) NOT NULL CHECK (transaction_amount >= 0),
    payment_channel VARCHAR(32) NOT NULL DEFAULT 'NACH_AUTO_DEBIT',
    reference_hash VARCHAR(64) NOT NULL UNIQUE,
    CONSTRAINT fk_tx_loan FOREIGN KEY (loan_id) REFERENCES loans(loan_id),
    INDEX idx_tx_loan_date (loan_id, transaction_date)
);

-- 4. Repayments Monthly Installment Schedule
CREATE TABLE IF NOT EXISTS repayments (
    repayment_id VARCHAR(40) PRIMARY KEY,
    loan_id VARCHAR(32) NOT NULL,
    installment_month VARCHAR(16) NOT NULL,
    scheduled_amount DECIMAL(16, 2) NOT NULL CHECK (scheduled_amount >= 0),
    actual_paid_amount DECIMAL(16, 2) NOT NULL CHECK (actual_paid_amount >= 0),
    repayment_status VARCHAR(24) NOT NULL CHECK (repayment_status IN ('Paid', 'Partial', 'Missed')),
    days_late INTEGER NOT NULL DEFAULT 0,
    CONSTRAINT fk_repayments_loan FOREIGN KEY (loan_id) REFERENCES loans(loan_id),
    INDEX idx_repayments_loan_month (loan_id, installment_month),
    INDEX idx_repayments_status (repayment_status)
);

-- 5. Credit Risk Dual-Scoring Assessments (Rule-Based + 5-Factor Logistic PD)
CREATE TABLE IF NOT EXISTS credit_risk (
    risk_assessment_id VARCHAR(40) PRIMARY KEY,
    loan_id VARCHAR(32) NOT NULL UNIQUE,
    customer_id VARCHAR(32) NOT NULL,
    rule_risk_score INTEGER NOT NULL CHECK (rule_risk_score BETWEEN 0 AND 100),
    rule_risk_tier VARCHAR(32) NOT NULL CHECK (rule_risk_tier IN ('Low', 'Moderate', 'High', 'Critical')),
    ml_default_probability DECIMAL(6, 4) NOT NULL CHECK (ml_default_probability BETWEEN 0 AND 1),
    ml_risk_tier VARCHAR(32) NOT NULL CHECK (ml_risk_tier IN ('Low', 'Moderate', 'High', 'Critical')),
    expected_loss DECIMAL(16, 2) NOT NULL CHECK (expected_loss >= 0),
    is_watchlist_divergence BOOLEAN NOT NULL DEFAULT FALSE,
    evaluated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_risk_loan FOREIGN KEY (loan_id) REFERENCES loans(loan_id),
    INDEX idx_risk_tiers (rule_risk_tier, ml_risk_tier)
);

-- 6. ETL Pipeline Execution Telemetry Table
CREATE TABLE IF NOT EXISTS pipeline_runs (
    run_id VARCHAR(36) PRIMARY KEY,
    source_filename VARCHAR(255) NOT NULL,
    file_checksum VARCHAR(64) NOT NULL,
    pipeline_mode VARCHAR(32) NOT NULL CHECK (pipeline_mode IN ('FULL_LOAD', 'INCREMENTAL_UPSERT')),
    started_at TIMESTAMP NOT NULL,
    completed_at TIMESTAMP NOT NULL,
    duration_ms INTEGER NOT NULL,
    status VARCHAR(32) NOT NULL CHECK (status IN ('SUCCESS', 'COMPLETED_WITH_WARNINGS', 'FAILED')),
    extracted_rows INTEGER NOT NULL,
    valid_transformed_rows INTEGER NOT NULL,
    inserted_new_rows INTEGER NOT NULL,
    updated_changed_rows INTEGER NOT NULL,
    unchanged_skipped_rows INTEGER NOT NULL,
    rejected_quarantined_rows INTEGER NOT NULL,
    duplicate_rows_prevented INTEGER NOT NULL,
    INDEX idx_pipeline_started (started_at DESC),
    INDEX idx_pipeline_checksum (file_checksum)
);

-- 7. Data Quality Rule Execution & Quarantine Audit Table
CREATE TABLE IF NOT EXISTS data_quality_results (
    dq_result_id VARCHAR(40) PRIMARY KEY,
    run_id VARCHAR(36) NOT NULL,
    check_id VARCHAR(24) NOT NULL,
    check_name VARCHAR(120) NOT NULL,
    category VARCHAR(64) NOT NULL,
    records_evaluated INTEGER NOT NULL,
    records_passed INTEGER NOT NULL,
    records_failed INTEGER NOT NULL,
    pass_rate_pct DECIMAL(5, 2) NOT NULL,
    status VARCHAR(16) NOT NULL CHECK (status IN ('PASSED', 'WARNING', 'FAILED')),
    CONSTRAINT fk_dq_run FOREIGN KEY (run_id) REFERENCES pipeline_runs(run_id),
    INDEX idx_dq_run_status (run_id, status)
);

-- -----------------------------------------------------------------------------
-- LAYER 2: KIMBALL DIMENSIONAL STAR-SCHEMA DATA WAREHOUSE MART (OLAP)
-- -----------------------------------------------------------------------------

-- Dimension 1: dim_customer
CREATE TABLE IF NOT EXISTS dim_customer (
    customer_sk INTEGER PRIMARY KEY,
    customer_id VARCHAR(32) NOT NULL UNIQUE,
    customer_segment VARCHAR(64) NOT NULL,
    credit_score_band VARCHAR(32) NOT NULL,
    income_tier VARCHAR(32) NOT NULL,
    home_ownership VARCHAR(16) NOT NULL,
    region VARCHAR(64) NOT NULL,
    effective_from DATE NOT NULL,
    is_current BOOLEAN NOT NULL DEFAULT TRUE
);

-- Dimension 2: dim_loan_grade
CREATE TABLE IF NOT EXISTS dim_loan_grade (
    grade_sk INTEGER PRIMARY KEY,
    loan_grade CHAR(1) NOT NULL UNIQUE,
    risk_band_description VARCHAR(64) NOT NULL,
    target_spread_bps INTEGER NOT NULL,
    basel_risk_weight_pct DECIMAL(5, 2) NOT NULL
);

-- Dimension 3: dim_date
CREATE TABLE IF NOT EXISTS dim_date (
    date_sk INTEGER PRIMARY KEY, -- YYYYMMDD
    calendar_date DATE NOT NULL UNIQUE,
    calendar_year INTEGER NOT NULL,
    calendar_quarter VARCHAR(8) NOT NULL,
    calendar_month INTEGER NOT NULL,
    month_name VARCHAR(16) NOT NULL,
    fiscal_quarter VARCHAR(12) NOT NULL
);

-- Fact Table: fact_loan_performance (Central Analytical Star Schema Fact Table)
CREATE TABLE IF NOT EXISTS fact_loan_performance (
    loan_fact_sk BIGINT PRIMARY KEY,
    loan_id VARCHAR(32) NOT NULL UNIQUE,
    customer_sk INTEGER NOT NULL REFERENCES dim_customer(customer_sk),
    grade_sk INTEGER NOT NULL REFERENCES dim_loan_grade(grade_sk),
    origination_date_sk INTEGER NOT NULL REFERENCES dim_date(date_sk),
    loan_purpose VARCHAR(64) NOT NULL,
    principal_amount DECIMAL(16, 2) NOT NULL,
    outstanding_balance DECIMAL(16, 2) NOT NULL,
    overdue_amount DECIMAL(16, 2) NOT NULL,
    total_scheduled_amount DECIMAL(16, 2) NOT NULL,
    total_repaid_amount DECIMAL(16, 2) NOT NULL,
    eligible_recovery_balance DECIMAL(16, 2) NOT NULL,
    recovery_amount DECIMAL(16, 2) NOT NULL,
    days_past_due INTEGER NOT NULL,
    default_indicator SMALLINT NOT NULL,
    rule_risk_score INTEGER NOT NULL,
    ml_default_probability DECIMAL(6, 4) NOT NULL,
    expected_loss DECIMAL(16, 2) NOT NULL,
    etl_run_id VARCHAR(36) NOT NULL REFERENCES pipeline_runs(run_id),
    INDEX idx_fact_grade_customer (grade_sk, customer_sk),
    INDEX idx_fact_origination_date (origination_date_sk)
);

-- Analytical View: Loan Grade Performance Summary
CREATE VIEW vw_grade_performance AS
SELECT
    loan_grade,
    COUNT(loan_id) AS loan_count,
    SUM(principal_amount) AS total_principal,
    SUM(outstanding_balance) AS total_exposure,
    ROUND(AVG(principal_amount), 2) AS average_loan_amount,
    SUM(CASE WHEN default_indicator = 1 THEN 1 ELSE 0 END) AS default_count,
    ROUND(SUM(CASE WHEN default_indicator = 1 THEN 1.0 ELSE 0.0 END) / COUNT(loan_id) * 100, 2) AS default_rate_pct,
    ROUND(AVG(interest_rate), 2) AS avg_interest_rate_pct,
    SUM(eligible_recovery_balance) AS eligible_recovery_balance,
    SUM(recovery_amount) AS total_recovered_amount,
    CASE
        WHEN SUM(eligible_recovery_balance) > 0
        THEN ROUND(SUM(recovery_amount) / SUM(eligible_recovery_balance) * 100, 2)
        ELSE 0
    END AS recovery_rate_pct
FROM loans
GROUP BY loan_grade
ORDER BY loan_grade;
