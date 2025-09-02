/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AggregatedMetrics, CampaignMetric } from "../types";
import { formatCurrency, formatNumber, formatPercentage } from "../utils";

/**
 * Calculates aggregated metrics from a list of campaign metrics.
 * @param metrics An array of CampaignMetric objects.
 * @returns An AggregatedMetrics object.
 */
export function calculateAggregatedMetrics(metrics: CampaignMetric[]): AggregatedMetrics {
    return metrics.reduce((acc, metric) => {
        acc.cost += metric.cost || 0;
        acc.conversions += metric.conversions || 0;
        acc.clicks += metric.clicks || 0;
        acc.impressions += metric.impressions || 0;
        acc.reach += metric.reach || 0;
        return acc;
    }, { cost: 0, conversions: 0, clicks: 0, impressions: 0, reach: 0 });
}

/**
 * Renders the main media summary table with data for Google, Meta, and totals.
 * @param googleMetrics Aggregated metrics for Google.
 * @param metaMetrics Aggregated metrics for Meta.
 */
export function renderMediaSummaryTable(googleMetrics: AggregatedMetrics, metaMetrics: AggregatedMetrics): void {
    const tableBody = document.getElementById('mediaSummaryTable')?.querySelector('tbody');
    if (!tableBody) return;
    
    tableBody.innerHTML = ''; // Clear previous data

    const platforms = [
        { name: 'Meta Ads', data: metaMetrics, className: 'meta-row' },
        { name: 'Google Ads', data: googleMetrics, className: 'google-row' }
    ];

    let grandTotalInvestment = 0;
    let grandTotalImpressions = 0;
    let grandTotalReach = 0;
    let grandTotalClicks = 0;
    let grandTotalConversions = 0;

    platforms.forEach(platform => {
        grandTotalInvestment += platform.data.cost;
        grandTotalImpressions += platform.data.impressions;
        grandTotalReach += platform.data.reach;
        grandTotalClicks += platform.data.clicks;
        grandTotalConversions += platform.data.conversions;

        const row = tableBody.insertRow();
        row.className = platform.className;
        
        const ctr = platform.data.impressions > 0 ? (platform.data.clicks / platform.data.impressions) * 100 : 0;
        const cpc = platform.data.clicks > 0 ? platform.data.cost / platform.data.clicks : 0;
        const cpm = platform.data.impressions > 0 ? (platform.data.cost / platform.data.impressions) * 1000 : 0;
        const costPerConversion = platform.data.conversions > 0 ? platform.data.cost / platform.data.conversions : 0;

        row.insertCell().textContent = platform.name;
        row.insertCell().textContent = formatCurrency(platform.data.cost);
        row.insertCell().textContent = formatNumber(platform.data.impressions);
        row.insertCell().textContent = formatNumber(platform.data.reach); 
        row.insertCell().textContent = formatNumber(platform.data.clicks);
        row.insertCell().textContent = formatPercentage(ctr);
        row.insertCell().textContent = formatCurrency(cpc);
        row.insertCell().textContent = formatCurrency(cpm);
        row.insertCell().textContent = formatNumber(platform.data.conversions);
        row.insertCell().textContent = formatCurrency(costPerConversion);
    });

    // Grand Totals Row
    const totalRow = tableBody.insertRow();
    totalRow.className = 'grand-total-row';

    const grandTotalCtr = grandTotalImpressions > 0 ? (grandTotalClicks / grandTotalImpressions) * 100 : 0;
    const grandTotalCpc = grandTotalClicks > 0 ? grandTotalInvestment / grandTotalClicks : 0;
    const grandTotalCpm = grandTotalImpressions > 0 ? (grandTotalInvestment / grandTotalImpressions) * 1000 : 0;
    const grandTotalCostPerConversion = grandTotalConversions > 0 ? grandTotalInvestment / grandTotalConversions : 0;
    
    totalRow.insertCell().textContent = 'Totais';
    totalRow.insertCell().textContent = formatCurrency(grandTotalInvestment);
    totalRow.insertCell().textContent = formatNumber(grandTotalImpressions);
    totalRow.insertCell().textContent = formatNumber(grandTotalReach);
    totalRow.insertCell().textContent = formatNumber(grandTotalClicks);
    totalRow.insertCell().textContent = formatPercentage(grandTotalCtr);
    totalRow.insertCell().textContent = formatCurrency(grandTotalCpc);
    totalRow.insertCell().textContent = formatCurrency(grandTotalCpm);
    totalRow.insertCell().textContent = formatNumber(grandTotalConversions);
    totalRow.insertCell().textContent = formatCurrency(grandTotalCostPerConversion);
}
