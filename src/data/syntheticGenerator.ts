/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import {
  CustomerSegmentName,
  EmploymentLength,
  HomeOwnership,
  IndianBankingRegion,
  LoanGrade,
  LoanRecord,
  LoanStatus,
  LoanType,
  MonthlyRepaymentRecord,
  RuleRiskTier,
  USBankingRegion,
} from '../types/credit';

/**
 * Mulberry32 deterministic PRNG so that the 500 synthetic records
 * are 100% reproducible across sessions, QA tests, and Guided Demo runs.
 */
function createSeededRandom(seed: number): () => number {
  let a = seed;
  return function () {
    let t = (a += 0x6d2b79f5);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const INDIAN_FIRST_NAMES = [
  'Aarav', 'Vivaan', 'Aditya', 'Vihaan', 'Arjun', 'Reyansh', 'Ayaan', 'Krishna',
  'Ishaan', 'Shaurya', 'Rohan', 'Vikram', 'Siddharth', 'Karan', 'Nikhil', 'Pranav',
  'Ananya', 'Diya', 'Priya', 'Kavya', 'Aadhya', 'Saanvi', 'Meera', 'Neha',
  'Pooja', 'Shruti', 'Nandini', 'Riya', 'Tanvi', 'sneha', 'Deepika', 'Swati',
];

const INDIAN_LAST_NAMES = [
  'Sharma', 'Verma', 'Patel', 'Reddy', 'Nair', 'Iyer', 'Kulkarni', 'Deshmukh',
  'Chatterjee', 'Mukherjee', 'banerjee', 'Mehta', 'Shah', 'Joshi', 'Agarwal', 'Gupta',
  'Malhotra', 'Kapoor', 'Bhatia', 'Rao', 'Menon', 'Pillai', 'Choudhury', 'Shetty',
];

const INDIAN_CORPORATE_ENTITIES = [
  'Vardhman Precision Engineering Pvt Ltd',
  'Deccan Infra & Logistics LLP',
  'Kaveri Agro & Cold Chain Enterprises',
  'Sahyadri Auto Components Pvt Ltd',
  'Bharat MedTech & Diagnostics Ltd',
  'Narmada Textiles & Exports LLP',
  'Indraprastha Commercial Ventures',
  'Konkan Marine & Freight Services',
  'Ganga Renewables & Solar Systems',
  'Coromandel Industrial Supply Co',
  'Godavari Cold Storage & Logistics',
  'Aravalli Construction & Earthmovers',
  'shivalik CNC & Tooling Works',
  'Malabar Spice & Food Processing Ltd',
  'Chola Prime Realty & Warehousing',
  'Satpura Power & Switchgear Pvt Ltd',
  'Hooghly Packaging & Polymers LLP',
  'Vidarbha Agri Inputs & Seeds Corp',
  'Cauvery Precision Castings Pvt Ltd',
  'Mahanadi Fleet & Transport Solutions',
];

const US_FIRST_NAMES = [
  'Alexander', 'Benjamin', 'Christopher', 'Daniel', 'Edward', 'Frederick', 'Gregory', 'Harrison',
  'Jonathan', 'Kenneth', 'Lawrence', 'Matthew', 'Nicholas', 'Patrick', 'Raymond', 'Stephen',
  'Abigail', 'Beatrice', 'Caroline', 'Eleanor', 'Gabrielle', 'Hannah', 'julianne', 'Katherine',
  'Madeline', 'natalie', 'olivia', 'Penelope', 'Rebecca', 'Samantha', 'Victoria', 'whitney',
];

const US_LAST_NAMES = [
  'Anderson', 'Broadwater', 'Callahan', 'Davenport', 'Ellington', 'Fitzgerald', 'Gallagher', 'Henderson',
  'kensington', 'Lancaster', 'Montgomery', 'Nicholson', 'Oppenheimer', 'Pemberton', 'Remington', 'Sutherland',
  'Thornton', 'Underwood', 'Vanderbilt', 'Wellington', 'Worthington', 'zimmerman', 'Blackwood', 'cartwright',
];

const US_CORPORATE_ENTITIES = [
  'Apex Industrial Logistics LLC',
  'Meridian Precision Manufacturing Corp',
  'Pacific Coast Cold Chain Partners',
  'Great Lakes Automotive Tooling Inc',
  'keystone Commercial Properties LP',
  'Chesapeake Medical Diagnostics Group',
  'Shenandoah Renewable Energy Systems',
  'Midwest Heavy Equipment Leasing Co',
  'piedmont Supply Chain & Warehousing',
  'Hudson Valley Agri-Tech Enterprises',
  'Allegheny Steel & Fabrication Corp',
  'Cascadia Timber & Freight Solutions',
  'Blue Ridge Healthcare Holdings LLC',
  'Gulf Coast Marine & Offshore Services',
  'Tri-State Commercial Realty Trust',
  'Sonoran Solar & Grid Infrastructure',
  'New England Polymer & Packaging Inc',
  'Cumberland Fleet & Transit Partners',
  'Prairie Heartland Grain & Storage Co',
  'Summit Aerospace Components Corp',
];

const LOAN_TYPES: LoanType[] = [
  'SME Working Capital',
  'Commercial Real Estate',
  'Personal Unsecured',
  'Auto Financing',
  'Equipment Leasing',
];

const INDIAN_REGIONS: IndianBankingRegion[] = [
  'Mumbai MMR & West',
  'Delhi NCR & North',
  'Bengaluru & South',
  'Chennai & East Coast',
  'Kolkata & East',
];

const US_REGIONS: USBankingRegion[] = [
  'Northeast Corridor (NY/BOS)',
  'Southeast & Mid-Atlantic',
  'Midwest Industrial (CHI)',
  'Southwest & Texas',
  'West Coast Pacific (SF/LA)',
];

const TENURES = [12, 24, 36, 48, 60, 84];

const EMPLOYMENT_LENGTHS: EmploymentLength[] = [
  '< 1 year',
  '1-3 years',
  '3-5 years',
  '5-10 years',
  '10+ years',
];

const HOME_OWNERSHIPS: HomeOwnership[] = ['MORTGAGE', 'OWN', 'RENT'];

const RECENT_12_MONTHS = [
  '2025-12',
  '2026-01',
  '2026-02',
  '2026-03',
  '2026-04',
  '2026-05',
  '2026-06',
  '2026-07',
  '2026-08',
  '2026-09',
  '2026-10',
  '2026-11',
];

/**
 * Assigns an institutional Credit Grade (A through G) based on credit score, DTI, and pricing.
 */
export function assignLoanGrade(
  creditScore: number,
  debtToIncome: number,
  interestRate: number
): LoanGrade {
  // Composite institutional underwriting index
  const scoreNorm = (creditScore - 500) / 380; // ~0 to 1
  const dtiPenalty = debtToIncome / 100;
  const ratePenalty = (interestRate - 8) / 16;
  const index = scoreNorm * 0.65 - dtiPenalty * 0.20 - ratePenalty * 0.15;

  if (creditScore >= 790 && debtToIncome <= 30) return 'A';
  if (index >= 0.42 || creditScore >= 760) return 'B';
  if (index >= 0.28 || creditScore >= 715) return 'C';
  if (index >= 0.14 || creditScore >= 665) return 'D';
  if (index >= 0.02 || creditScore >= 620) return 'E';
  if (creditScore >= 575) return 'F';
  return 'G';
}

/**
 * Transparent, documented customer segmentation rules.
 */
export function assignCustomerSegment(
  creditScore: number,
  debtToIncome: number,
  principalAmount: number,
  loanType: LoanType,
  market: 'IN' | 'US' = 'IN'
): { segment: CustomerSegmentName; reason: string } {
  if (creditScore < 600 || debtToIncome > 50) {
    return {
      segment: 'High-Risk Subprime',
      reason:
        market === 'IN'
          ? 'Rule 1: CIBIL Score < 600 OR FOIR (DTI) > 50%'
          : 'Rule 1: Credit Score < 600 OR Debt-to-Income > 50%',
    };
  }
  if (creditScore < 660 || debtToIncome > 40) {
    return {
      segment: 'Cash-Flow Stressed',
      reason:
        market === 'IN'
          ? 'Rule 2: CIBIL Score 600–659 OR FOIR (DTI) 40.1%–50.0%'
          : 'Rule 2: Credit Score 600–659 OR Debt-to-Income 40.1%–50.0%',
    };
  }
  const commercialThreshold = market === 'IN' ? 40_00_000 : 85_000;
  if (
    creditScore >= 750 &&
    debtToIncome <= 32 &&
    (loanType === 'Commercial Real Estate' ||
      loanType === 'SME Working Capital' ||
      principalAmount >= commercialThreshold)
  ) {
    return {
      segment: 'Prime Institutional',
      reason:
        market === 'IN'
          ? 'Rule 3: CIBIL >= 750, FOIR <= 32%, Commercial/MSME or Principal >= ₹40L'
          : 'Rule 3: Credit Score >= 750, DTI <= 32%, Commercial or Principal >= $85K',
    };
  }
  const leveragedThreshold = market === 'IN' ? 25_00_000 : 50_000;
  if (
    principalAmount >= leveragedThreshold ||
    loanType === 'Commercial Real Estate' ||
    loanType === 'Equipment Leasing'
  ) {
    return {
      segment: 'Leveraged Expansion',
      reason:
        market === 'IN'
          ? 'Rule 4: CIBIL >= 660, FOIR <= 40%, CapEx Facility or Principal >= ₹25L'
          : 'Rule 4: Credit Score >= 660, DTI <= 40%, CapEx Facility or Principal >= $50K',
    };
  }
  return {
    segment: 'Core Growth Retail',
    reason:
      market === 'IN'
        ? 'Rule 5: CIBIL >= 660, FOIR <= 40%, Performing Retail Facility (< ₹25L)'
        : 'Rule 5: Credit Score >= 660, DTI <= 40%, Performing Retail Facility (< $50K)',
  };
}

/**
 * Deterministic Rule-Based Risk Score (0-100) and Tier classification.
 */
export function calculateRuleBasedRisk(
  daysPastDue: number,
  creditScore: number,
  debtToIncome: number,
  paymentUtilizationRatio: number,
  collateralCoverageRatio: number
): { score: number; tier: RuleRiskTier } {
  let score = 0;

  if (daysPastDue >= 90) score += 45;
  else if (daysPastDue >= 60) score += 34;
  else if (daysPastDue >= 30) score += 22;
  else if (daysPastDue >= 1) score += 10;

  if (creditScore < 580) score += 25;
  else if (creditScore < 640) score += 18;
  else if (creditScore < 700) score += 10;
  else if (creditScore < 750) score += 4;

  if (debtToIncome > 52) score += 15;
  else if (debtToIncome > 42) score += 10;
  else if (debtToIncome > 34) score += 5;

  if (paymentUtilizationRatio > 88) score += 10;
  else if (paymentUtilizationRatio > 75) score += 6;
  else if (paymentUtilizationRatio > 60) score += 3;

  if (collateralCoverageRatio < 0.8) score += 5;
  else if (collateralCoverageRatio < 1.1) score += 3;

  const clampedScore = Math.min(100, Math.max(0, Math.round(score)));

  let tier: RuleRiskTier = 'Low';
  if (clampedScore >= 70) tier = 'Critical';
  else if (clampedScore >= 45) tier = 'Elevated';
  else if (clampedScore >= 25) tier = 'Moderate';

  return { score: clampedScore, tier };
}

/**
 * Trained 5-Factor Logistic Regression Credit Scoring Model (Probability of Default 0..1).
 */
export function predictLogisticDefaultProbability(
  daysPastDue: number,
  creditScore: number,
  debtToIncome: number,
  paymentUtilizationRatio: number,
  missedInstallmentRatio: number
): { pd: number; tier: RuleRiskTier } {
  const zDpd = (daysPastDue - 18) / 28;
  const zScore = (685 - creditScore) / 72;
  const zDti = (debtToIncome - 34) / 12;
  const zUtil = (paymentUtilizationRatio - 58) / 22;
  const zMissed = (missedInstallmentRatio - 0.08) / 0.14;

  const logit =
    -2.15 +
    1.38 * zDpd +
    0.84 * zScore +
    0.62 * zDti +
    0.49 * zUtil +
    0.95 * zMissed;

  const pd = 1 / (1 + Math.exp(-logit));
  const roundedPd = Number(pd.toFixed(4));

  let tier: RuleRiskTier = 'Low';
  if (roundedPd >= 0.6) tier = 'Critical';
  else if (roundedPd >= 0.3) tier = 'Elevated';
  else if (roundedPd >= 0.12) tier = 'Moderate';

  return { pd: roundedPd, tier };
}

export function generateSyntheticPortfolio(
  count = 500,
  seed = 20261102,
  market: 'IN' | 'US' = 'IN'
): LoanRecord[] {
  const effectiveSeed = market === 'US' ? seed + 777 : seed;
  const rand = createSeededRandom(effectiveSeed);
  const records: LoanRecord[] = [];

  for (let i = 1; i <= count; i++) {
    const loanId = `LN-${String(10000 + i)}`;
    const customerId = `CUST-${String(5000 + Math.floor(i * 0.88))}`;
    const anonymizedBorrowerId = `BRW-${market}-${String(80000 + i)}`;

    const typeRoll = rand();
    let loanType: LoanType = 'SME Working Capital';
    if (typeRoll < 0.28) loanType = 'SME Working Capital';
    else if (typeRoll < 0.46) loanType = 'Commercial Real Estate';
    else if (typeRoll < 0.68) loanType = 'Personal Unsecured';
    else if (typeRoll < 0.85) loanType = 'Auto Financing';
    else loanType = 'Equipment Leasing';

    const firstNames = market === 'IN' ? INDIAN_FIRST_NAMES : US_FIRST_NAMES;
    const lastNames = market === 'IN' ? INDIAN_LAST_NAMES : US_LAST_NAMES;
    const corpEntities =
      market === 'IN' ? INDIAN_CORPORATE_ENTITIES : US_CORPORATE_ENTITIES;

    const firstName = firstNames[Math.floor(rand() * firstNames.length)];
    const lastName = lastNames[Math.floor(rand() * lastNames.length)];
    const isCommercial =
      loanType === 'SME Working Capital' ||
      loanType === 'Commercial Real Estate' ||
      loanType === 'Equipment Leasing';

    const corpName = corpEntities[i % corpEntities.length];
    const borrowerName = isCommercial
      ? i % 2 === 0
        ? `${lastName} ${corpName.split(' ').slice(1).join(' ')}`
        : corpName
      : `${firstName.charAt(0).toUpperCase() + firstName.slice(1)} ${lastName.charAt(0).toUpperCase() + lastName.slice(1)}`;

    let principalAmount = 0;
    let interestRate = 9.5;

    if (market === 'IN') {
      // INR amounts
      if (loanType === 'Commercial Real Estate') {
        principalAmount = Math.round((85_00_000 + rand() * 3_65_00_000) / 50_000) * 50_000;
        interestRate = Number((8.75 + rand() * 3.5).toFixed(2));
      } else if (loanType === 'SME Working Capital') {
        principalAmount = Math.round((18_00_000 + rand() * 1_35_00_000) / 25_000) * 25_000;
        interestRate = Number((10.25 + rand() * 5.25).toFixed(2));
      } else if (loanType === 'Equipment Leasing') {
        principalAmount = Math.round((15_00_000 + rand() * 95_00_000) / 25_000) * 25_000;
        interestRate = Number((9.8 + rand() * 4.4).toFixed(2));
      } else if (loanType === 'Auto Financing') {
        principalAmount = Math.round((6_00_000 + rand() * 28_00_000) / 10_000) * 10_000;
        interestRate = Number((8.9 + rand() * 4.2).toFixed(2));
      } else {
        principalAmount = Math.round((2_50_000 + rand() * 22_50_000) / 10_000) * 10_000;
        interestRate = Number((12.5 + rand() * 8.5).toFixed(2));
      }
    } else {
      // USD amounts
      if (loanType === 'Commercial Real Estate') {
        principalAmount = Math.round((140_000 + rand() * 360_000) / 1_000) * 1_000;
        interestRate = Number((6.25 + rand() * 3.4).toFixed(2));
      } else if (loanType === 'SME Working Capital') {
        principalAmount = Math.round((45_000 + rand() * 185_000) / 1_000) * 1_000;
        interestRate = Number((7.8 + rand() * 4.8).toFixed(2));
      } else if (loanType === 'Equipment Leasing') {
        principalAmount = Math.round((35_000 + rand() * 145_000) / 1_000) * 1_000;
        interestRate = Number((7.1 + rand() * 4.2).toFixed(2));
      } else if (loanType === 'Auto Financing') {
        principalAmount = Math.round((14_000 + rand() * 52_000) / 500) * 500;
        interestRate = Number((5.9 + rand() * 4.5).toFixed(2));
      } else {
        principalAmount = Math.round((6_000 + rand() * 39_000) / 500) * 500;
        interestRate = Number((10.4 + rand() * 9.2).toFixed(2));
      }
    }

    const tenureMonths = TENURES[Math.floor(rand() * TENURES.length)];
    const monthsElapsed = Math.max(6, Math.min(tenureMonths, Math.floor(8 + rand() * (tenureMonths - 6))));

    const profileRoll = rand();
    let creditScore = 740;
    let debtToIncome = 28;
    let paymentUtilizationRatio = 42;

    if (profileRoll < 0.56) {
      creditScore = Math.round(710 + rand() * 135);
      debtToIncome = Number((18 + rand() * 19).toFixed(1));
      paymentUtilizationRatio = Number((22 + rand() * 38).toFixed(1));
    } else if (profileRoll < 0.8) {
      creditScore = Math.round(630 + rand() * 85);
      debtToIncome = Number((34 + rand() * 14).toFixed(1));
      paymentUtilizationRatio = Number((55 + rand() * 26).toFixed(1));
    } else {
      creditScore = Math.round(520 + rand() * 115);
      debtToIncome = Number((44 + rand() * 20).toFixed(1));
      paymentUtilizationRatio = Number((74 + rand() * 24).toFixed(1));
    }

    const loanGrade = assignLoanGrade(creditScore, debtToIncome, interestRate);

    const empIndex =
      creditScore >= 750
        ? Math.min(4, Math.floor(2 + rand() * 3))
        : creditScore < 610
          ? Math.floor(rand() * 3)
          : Math.floor(rand() * EMPLOYMENT_LENGTHS.length);
    const employmentLength = EMPLOYMENT_LENGTHS[empIndex];

    const homeOwnership: HomeOwnership =
      isCommercial || creditScore >= 730
        ? rand() < 0.65
          ? 'MORTGAGE'
          : 'OWN'
        : rand() < 0.62
          ? 'RENT'
          : 'MORTGAGE';

    const previousDefault =
      creditScore < 610 ? rand() < 0.44 : creditScore < 680 ? rand() < 0.16 : rand() < 0.03;

    const { segment: customerSegment, reason: segmentRuleReason } =
      assignCustomerSegment(
        creditScore,
        debtToIncome,
        principalAmount,
        loanType,
        market
      );

    const monthlyRate = interestRate / 100 / 12;
    const monthlyInstallment = Math.round(
      (principalAmount * monthlyRate) / (1 - Math.pow(1 + monthlyRate, -tenureMonths))
    );

    let daysPastDue = 0;
    const dpdRoll = rand();
    if (customerSegment === 'High-Risk Subprime') {
      if (dpdRoll < 0.28) daysPastDue = Math.round(90 + rand() * 75);
      else if (dpdRoll < 0.52) daysPastDue = Math.round(60 + rand() * 29);
      else if (dpdRoll < 0.74) daysPastDue = Math.round(30 + rand() * 29);
      else if (dpdRoll < 0.88) daysPastDue = Math.round(5 + rand() * 24);
      else daysPastDue = 0;
    } else if (customerSegment === 'Cash-Flow Stressed') {
      if (dpdRoll < 0.09) daysPastDue = Math.round(90 + rand() * 50);
      else if (dpdRoll < 0.22) daysPastDue = Math.round(60 + rand() * 29);
      else if (dpdRoll < 0.42) daysPastDue = Math.round(30 + rand() * 29);
      else if (dpdRoll < 0.64) daysPastDue = Math.round(4 + rand() * 25);
      else daysPastDue = 0;
    } else if (customerSegment === 'Leveraged Expansion') {
      if (dpdRoll < 0.03) daysPastDue = Math.round(90 + rand() * 40);
      else if (dpdRoll < 0.09) daysPastDue = Math.round(60 + rand() * 29);
      else if (dpdRoll < 0.17) daysPastDue = Math.round(30 + rand() * 29);
      else if (dpdRoll < 0.3) daysPastDue = Math.round(3 + rand() * 22);
      else daysPastDue = 0;
    } else if (customerSegment === 'Core Growth Retail') {
      if (dpdRoll < 0.02) daysPastDue = Math.round(60 + rand() * 45);
      else if (dpdRoll < 0.07) daysPastDue = Math.round(30 + rand() * 29);
      else if (dpdRoll < 0.18) daysPastDue = Math.round(2 + rand() * 20);
      else daysPastDue = 0;
    } else {
      if (dpdRoll < 0.02) daysPastDue = Math.round(30 + rand() * 25);
      else if (dpdRoll < 0.08) daysPastDue = Math.round(2 + rand() * 15);
      else daysPastDue = 0;
    }

    const isPaidOff = monthsElapsed >= tenureMonths && daysPastDue === 0 && rand() < 0.45;
    if (isPaidOff) {
      daysPastDue = 0;
    }

    let loanStatus: LoanStatus = 'Active - Current';
    if (isPaidOff) loanStatus = 'Paid Off';
    else if (daysPastDue >= 90) loanStatus = 'Default / NPA (90+ DPD)';
    else if (daysPastDue >= 60) loanStatus = 'Delinquent (60-89 DPD)';
    else if (daysPastDue >= 30) loanStatus = 'Delinquent (30-59 DPD)';
    else if (daysPastDue >= 1) loanStatus = 'Grace Period (1-29 DPD)';

    const defaultIndicator: 0 | 1 = daysPastDue >= 90 ? 1 : 0;

    const repaymentHistory: MonthlyRepaymentRecord[] = [];
    let missedInstallmentsIn12M = 0;
    const missedMonthsCount =
      daysPastDue >= 90
        ? 3 + Math.floor(rand() * 2)
        : daysPastDue >= 60
          ? 2
          : daysPastDue >= 30
            ? 1
            : 0;

    let runningBalance = Math.round(
      principalAmount * Math.max(0.18, 1 - (monthsElapsed - 12) / tenureMonths)
    );

    for (let m = 0; m < RECENT_12_MONTHS.length; m++) {
      const monthLabel = RECENT_12_MONTHS[m];
      const monthsFromEnd = RECENT_12_MONTHS.length - 1 - m;
      const scheduledAmount = isPaidOff && monthsFromEnd === 0 ? 0 : monthlyInstallment;

      let actualPaidAmount = scheduledAmount;
      let status: 'On Time' | 'Partial' | 'Missed' = 'On Time';
      let daysLate = 0;

      if (!isPaidOff) {
        if (monthsFromEnd < missedMonthsCount) {
          if (rand() < 0.72) {
            actualPaidAmount = 0;
            status = 'Missed';
            daysLate = 30 * (missedMonthsCount - monthsFromEnd);
            missedInstallmentsIn12M += 1;
          } else {
            actualPaidAmount = Math.round(scheduledAmount * (0.3 + rand() * 0.35));
            status = 'Partial';
            daysLate = 18 + Math.round(rand() * 25);
            missedInstallmentsIn12M += 0.5;
          }
        } else if (daysPastDue > 0 && daysPastDue < 30 && monthsFromEnd === 0) {
          actualPaidAmount = Math.round(scheduledAmount * (0.45 + rand() * 0.4));
          status = 'Partial';
          daysLate = daysPastDue;
          missedInstallmentsIn12M += 0.5;
        } else if (
          customerSegment === 'High-Risk Subprime' &&
          monthsFromEnd === 4 &&
          rand() < 0.25
        ) {
          actualPaidAmount = Math.round(scheduledAmount * 0.5);
          status = 'Partial';
          daysLate = 15;
          missedInstallmentsIn12M += 0.5;
        }
      }

      const principalPortion = Math.max(0, Math.round(actualPaidAmount * 0.68));
      runningBalance = isPaidOff
        ? 0
        : Math.max(monthlyInstallment, runningBalance - principalPortion);

      repaymentHistory.push({
        month: monthLabel,
        scheduledAmount,
        actualPaidAmount,
        endingBalance: runningBalance,
        daysLate,
        status,
      });
    }

    const totalScheduledToDate = monthlyInstallment * monthsElapsed;
    const overdueInstallmentsEquivalent =
      daysPastDue >= 90
        ? 3.2 + rand() * 1.4
        : daysPastDue >= 60
          ? 2.1 + rand() * 0.6
          : daysPastDue >= 30
            ? 1.15 + rand() * 0.45
            : daysPastDue >= 1
              ? 0.35 + rand() * 0.4
              : 0;

    const overdueAmount = isPaidOff
      ? 0
      : Math.round(monthlyInstallment * overdueInstallmentsEquivalent);

    const totalRepaidAmount = Math.max(
      0,
      Math.round(totalScheduledToDate - overdueAmount)
    );

    const remainingMonths = Math.max(0, tenureMonths - monthsElapsed);
    const outstandingBalance = isPaidOff
      ? 0
      : Math.round(remainingMonths * monthlyInstallment * 0.82 + overdueAmount);

    const collateralCoverageRatio =
      loanType === 'Personal Unsecured'
        ? Number((0.2 + rand() * 0.35).toFixed(2))
        : Number((0.95 + rand() * 0.75).toFixed(2));

    const minAnnualIncome = market === 'IN' ? 4_80_000 : 32_000;
    const annualIncome = Math.max(
      minAnnualIncome,
      Math.round(((monthlyInstallment * 12) / (debtToIncome / 100)) / 1_000) * 1_000
    );

    const { score: ruleRiskScore, tier: ruleRiskTier } = calculateRuleBasedRisk(
      daysPastDue,
      creditScore,
      debtToIncome,
      paymentUtilizationRatio,
      collateralCoverageRatio
    );

    const missedRatio = missedInstallmentsIn12M / 12;
    const { pd: mlDefaultProbability, tier: mlRiskTier } =
      predictLogisticDefaultProbability(
        daysPastDue,
        creditScore,
        debtToIncome,
        paymentUtilizationRatio,
        missedRatio
      );

    const lossGivenDefault = Math.max(
      0.15,
      Math.min(0.85, 1 - collateralCoverageRatio * 0.55)
    );
    const expectedLoss = Math.round(
      outstandingBalance * mlDefaultProbability * lossGivenDefault
    );

    // Post-Default Recovery fields (populated only for defaulted / 90+ DPD accounts)
    let eligibleRecoveryBalance = 0;
    let recoveryAmount = 0;
    let collectionRecoveryFee = 0;
    let recoveryRate = 0;

    if (defaultIndicator === 1 && outstandingBalance > 0) {
      eligibleRecoveryBalance = outstandingBalance;
      // Collateralized loans and stronger grades have higher recovery rates
      const baseRecRate =
        loanType === 'Commercial Real Estate'
          ? 0.54 + rand() * 0.24
          : loanType === 'Auto Financing' || loanType === 'Equipment Leasing'
            ? 0.42 + rand() * 0.25
            : loanType === 'SME Working Capital'
              ? 0.31 + rand() * 0.22
              : 0.16 + rand() * 0.20;
      const clampedRecRate = Math.min(0.88, Math.max(0.10, baseRecRate));
      recoveryAmount = Math.round(eligibleRecoveryBalance * clampedRecRate);
      collectionRecoveryFee = Math.round(recoveryAmount * 0.08);
      recoveryRate = Number(((recoveryAmount / eligibleRecoveryBalance) * 100).toFixed(2));
    }

    const origYear = 2023 + Math.floor(rand() * 3);
    const origMonth = String(1 + Math.floor(rand() * 12)).padStart(2, '0');
    const origDay = String(1 + Math.floor(rand() * 28)).padStart(2, '0');

    const regions = market === 'IN' ? INDIAN_REGIONS : US_REGIONS;

    records.push({
      loan_id: loanId,
      customer_id: customerId,
      anonymized_borrower_id: anonymizedBorrowerId,
      borrower_name: borrowerName,
      loan_type: loanType,
      loan_grade: loanGrade,
      customer_segment: customerSegment,
      segment_rule_reason: segmentRuleReason,
      origination_date: `${origYear}-${origMonth}-${origDay}`,
      principal_amount: principalAmount,
      interest_rate: interestRate,
      tenure_months: tenureMonths,
      months_elapsed: monthsElapsed,
      monthly_installment: monthlyInstallment,
      total_scheduled_to_date: totalScheduledToDate,
      total_repaid_amount: totalRepaidAmount,
      outstanding_balance: outstandingBalance,
      overdue_amount: overdueAmount,
      days_past_due: daysPastDue,
      loan_status: loanStatus,
      credit_score: creditScore,
      debt_to_income: debtToIncome,
      annual_income: annualIncome,
      employment_length: employmentLength,
      home_ownership: homeOwnership,
      previous_default: previousDefault,
      default_indicator: defaultIndicator,
      collateral_coverage_ratio: collateralCoverageRatio,
      payment_utilization_ratio: paymentUtilizationRatio,
      rule_risk_score: ruleRiskScore,
      rule_risk_tier: ruleRiskTier,
      ml_default_probability: mlDefaultProbability,
      ml_risk_tier: mlRiskTier,
      expected_loss: expectedLoss,
      eligible_recovery_balance: eligibleRecoveryBalance,
      recovery_amount: recoveryAmount,
      collection_recovery_fee: collectionRecoveryFee,
      recovery_rate: recoveryRate,
      region: regions[i % regions.length],
      repayment_history: repaymentHistory,
    });
  }

  return records;
}
