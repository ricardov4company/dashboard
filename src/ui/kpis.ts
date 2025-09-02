/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { formatCurrency, formatNumber } from "../utils";

/**
 * Renders the four main global KPI cards.
 * @param totalInvestment The total amount invested.
 * @param totalImpressions The total number of impressions.
 * @param totalClicks The total number of clicks.
 * @param totalConversions The total number of conversions.
 */
export function renderGlobalKPIs(
    totalInvestment: number, 
    totalImpressions: number,
    totalClicks: number,
    totalConversions: number
): void {
    const investmentEl = document.getElementById('global-investment')?.querySelector('.global-kpi-value');
    const impressionsEl = document.getElementById('global-impressions')?.querySelector('.global-kpi-value');
    const clicksEl = document.getElementById('global-clicks')?.querySelector('.global-kpi-value');
    const conversionsEl = document.getElementById('global-conversions')?.querySelector('.global-kpi-value');

    if (investmentEl) investmentEl.textContent = formatCurrency(totalInvestment);
    if (impressionsEl) impressionsEl.textContent = formatNumber(totalImpressions);
    if (clicksEl) clicksEl.textContent = formatNumber(totalClicks);
    if (conversionsEl) conversionsEl.textContent = formatNumber(totalConversions);
}
