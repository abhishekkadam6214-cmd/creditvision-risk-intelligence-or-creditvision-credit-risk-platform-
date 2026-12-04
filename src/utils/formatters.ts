/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export type CurrencyCode = 'INR' | 'USD';

/**
 * Formats an exact monetary value in INR (en-IN grouping) or USD (en-US grouping).
 */
export function formatCurrency(
  amount: number,
  currency: CurrencyCode = 'INR'
): string {
  if (!Number.isFinite(amount)) return currency === 'INR' ? '₹0' : '$0';
  const rounded = Math.round(amount);
  if (currency === 'USD') {
    const sign = rounded < 0 ? '-' : '';
    return `${sign}$${Math.abs(rounded).toLocaleString('en-US')}`;
  }
  const sign = rounded < 0 ? '-' : '';
  return `${sign}₹${Math.abs(rounded).toLocaleString('en-IN')}`;
}

/**
 * Formats large monetary figures into executive compact units:
 * - INR: Crores (₹ Cr) and Lakhs (₹ L)
 * - USD: Millions ($M) and Thousands ($K)
 */
export function formatCurrencyCompact(
  amount: number,
  currency: CurrencyCode = 'INR',
  decimals = 2
): string {
  if (!Number.isFinite(amount)) return currency === 'INR' ? '₹0' : '$0';
  const abs = Math.abs(amount);
  const sign = amount < 0 ? '-' : '';

  if (currency === 'USD') {
    if (abs >= 1_000_000) {
      return `${sign}$${(abs / 1_000_000).toFixed(decimals)}M`;
    }
    if (abs >= 1_000) {
      return `${sign}$${(abs / 1_000).toFixed(1)}K`;
    }
    return `${sign}$${Math.round(abs).toLocaleString('en-US')}`;
  }

  if (abs >= 1_00_00_000) {
    return `${sign}₹${(abs / 1_00_00_000).toFixed(decimals)} Cr`;
  }
  if (abs >= 1_00_000) {
    return `${sign}₹${(abs / 1_00_000).toFixed(decimals)} L`;
  }
  return `${sign}₹${Math.round(abs).toLocaleString('en-IN')}`;
}

/**
 * Backward-compatible INR helpers used across existing components and tests.
 */
export function formatINR(amount: number): string {
  return formatCurrency(amount, 'INR');
}

export function formatINRCompact(amount: number, decimals = 2): string {
  return formatCurrencyCompact(amount, 'INR', decimals);
}

/**
 * Returns the asset classification label based on Days Past Due (DPD).
 */
export function getRBIAssetClassification(
  dpd: number,
  currency: CurrencyCode = 'INR'
): {
  code: string;
  label: string;
  stage: 'Stage 1' | 'Stage 2' | 'Stage 3';
} {
  if (currency === 'USD') {
    if (dpd === 0) {
      return { code: 'Current', label: 'Current (0 DPD)', stage: 'Stage 1' };
    }
    if (dpd <= 29) {
      return { code: '1-29 DPD', label: 'Grace / Early Arrears (1–29 DPD)', stage: 'Stage 1' };
    }
    if (dpd <= 59) {
      return { code: '30-59 DPD', label: 'Delinquent 30–59 DPD', stage: 'Stage 2' };
    }
    if (dpd <= 89) {
      return { code: '60-89 DPD', label: 'Delinquent 60–89 DPD', stage: 'Stage 2' };
    }
    return { code: 'Default 90+', label: 'Non-Accrual / Default (90+ DPD)', stage: 'Stage 3' };
  }

  if (dpd === 0) {
    return { code: 'Standard', label: 'Standard Asset (0 DPD)', stage: 'Stage 1' };
  }
  if (dpd <= 29) {
    return { code: 'SMA-0', label: 'SMA-0 (1–29 DPD)', stage: 'Stage 1' };
  }
  if (dpd <= 59) {
    return { code: 'SMA-1', label: 'SMA-1 (30–59 DPD)', stage: 'Stage 2' };
  }
  if (dpd <= 89) {
    return { code: 'SMA-2', label: 'SMA-2 (60–89 DPD)', stage: 'Stage 2' };
  }
  return { code: 'GNPA', label: 'Sub-Standard / GNPA (90+ DPD)', stage: 'Stage 3' };
}
