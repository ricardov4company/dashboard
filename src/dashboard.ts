/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { fetchCampaignMetricsForClient, fetchSalesMetricsForClient } from './api';
import { selectedClientId, selectedStartDate, selectedEndDate } from './state';
import { createPieChart, processDailyCostPerConversionData, renderSinglePlatformDailyCPVCChart } from './ui/charts';
import { renderGlobalKPIs } from './ui/kpis';
import { calculateAggregatedMetrics, renderMediaSummaryTable } from './ui/table';
import { updateCustomDateRangeTriggerText } from './ui/calendar';
import { PieChartDataItem, SinglePlatformDailyCPVCDataPoint, CampaignMetric, SalesMetric, AggregatedSalesMetrics, AggregatedUtmSalesMetrics } from './types';
import { formatCurrency, formatNumber } from './utils';

// --- Main Orchestrator ---

/**
 * Fetches all necessary data and updates the entire dashboard UI across all tabs.
 */
export async function updateDashboardData(): Promise<void> {
  updateCustomDateRangeTriggerText();
  
  // Fetch both datasets in parallel to improve loading performance
  const [campaignMetrics, salesMetrics] = await Promise.all([
    fetchCampaignMetricsForClient(selectedClientId, undefined, selectedStartDate, selectedEndDate),
    fetchSalesMetricsForClient(selectedClientId, selectedStartDate, selectedEndDate)
  ]);
  
  // Calculate total investment from campaign metrics, as it's needed by the sales tab
  // for calculating cost-per-metric.
  const totalInvestment = campaignMetrics.reduce((sum, metric) => sum + (metric.cost || 0), 0);
  
  // Update each dashboard tab with its relevant data
  renderCampaignsDashboard(campaignMetrics);
  renderSalesDashboard(salesMetrics, totalInvestment);
}

// --- CAMPAIGNS TAB LOGIC ---

/**
 * Renders all components on the Campaigns tab.
 * @param allMetricsForClientAndDateRange The filtered campaign metrics.
 */
function renderCampaignsDashboard(allMetricsForClientAndDateRange: CampaignMetric[]): void {
  // Filter metrics by platform
  const googleCampaignMetrics = allMetricsForClientAndDateRange.filter(m => m.campaign_platform_id === 'Google');
  const metaCampaignMetrics = allMetricsForClientAndDateRange.filter(m => m.campaign_platform_id === 'Meta');

  // Calculate aggregated metrics for each platform
  const googleAggregated = calculateAggregatedMetrics(googleCampaignMetrics);
  const metaAggregated = calculateAggregatedMetrics(metaCampaignMetrics);

  const totalInvestment = googleAggregated.cost + metaAggregated.cost;
  const totalImpressions = googleAggregated.impressions + metaAggregated.impressions;
  const totalClicks = googleAggregated.clicks + metaAggregated.clicks;
  const totalConversions = googleAggregated.conversions + metaAggregated.conversions;

  // Render all UI components with the new data
  renderGlobalKPIs(totalInvestment, totalImpressions, totalClicks, totalConversions);
  renderMediaSummaryTable(googleAggregated, metaAggregated);

  // Prepare and render Investment Pie Chart
  const totalInvestmentForPie = googleAggregated.cost + metaAggregated.cost;
  const investmentPieData: PieChartDataItem[] = [];
  if (totalInvestmentForPie > 0) {
      if (metaAggregated.cost > 0) {
        investmentPieData.push({
            label: 'Meta Ads', 
            value: metaAggregated.cost, 
            percentage: (metaAggregated.cost / totalInvestmentForPie) * 100, 
            color: getComputedStyle(document.documentElement).getPropertyValue('--accent-blue').trim()
        });
      }
      if (googleAggregated.cost > 0) {
        investmentPieData.push({
            label: 'Google Ads', 
            value: googleAggregated.cost, 
            percentage: (googleAggregated.cost / totalInvestmentForPie) * 100, 
            color: getComputedStyle(document.documentElement).getPropertyValue('--accent-orange').trim()
        });
      }
  }
  createPieChart('investmentPieChart', 'investmentPieLegend', investmentPieData, 'Distribuição de Investimento por Plataforma');

  // Prepare and render Conversions Pie Chart
  const totalConversionsForPie = googleAggregated.conversions + metaAggregated.conversions;
  const conversionsPieData: PieChartDataItem[] = [];
   if (totalConversionsForPie > 0) {
      if (metaAggregated.conversions > 0) {
        conversionsPieData.push({
            label: 'Meta Ads', 
            value: metaAggregated.conversions, 
            percentage: (metaAggregated.conversions / totalConversionsForPie) * 100, 
            color: getComputedStyle(document.documentElement).getPropertyValue('--accent-blue').trim()
        });
      }
      if (googleAggregated.conversions > 0) {
        conversionsPieData.push({
            label: 'Google Ads', 
            value: googleAggregated.conversions, 
            percentage: (googleAggregated.conversions / totalConversionsForPie) * 100, 
            color: getComputedStyle(document.documentElement).getPropertyValue('--accent-orange').trim()
        });
      }
  }
  createPieChart('conversionsPieChart', 'conversionsPieLegend', conversionsPieData, 'Distribuição de Conversões por Plataforma');
  
  // Prepare and render daily Cost Per Conversion line charts
  const dailyCPVCData = processDailyCostPerConversionData(allMetricsForClientAndDateRange);
  
  const googleDailyCPVC: SinglePlatformDailyCPVCDataPoint[] = dailyCPVCData.map(d => ({
      date: d.date,
      value: d.googleCostPerConversion
  }));
  const metaDailyCPVC: SinglePlatformDailyCPVCDataPoint[] = dailyCPVCData.map(d => ({
      date: d.date,
      value: d.metaCostPerConversion
  }));

  renderSinglePlatformDailyCPVCChart(
      googleDailyCPVC,
      'dailyGoogleCPVCChart', 
      'dailyGoogleCPVCLegend', 
      getComputedStyle(document.documentElement).getPropertyValue('--accent-orange').trim(),
      'Google Ads'
  );
  renderSinglePlatformDailyCPVCChart(
      metaDailyCPVC,
      'dailyMetaCPVCChart', 
      'dailyMetaCPVCLegend', 
      getComputedStyle(document.documentElement).getPropertyValue('--accent-blue').trim(),
      'Meta Ads'
  );
}


// --- SALES TAB LOGIC ---

/**
 * Renders all components on the Sales tab.
 * @param salesMetrics The filtered sales metrics.
 * @param totalInvestment The total campaign investment for the period.
 */
function renderSalesDashboard(salesMetrics: SalesMetric[], totalInvestment: number): void {
    const aggregatedSales = calculateAggregatedSalesMetrics(salesMetrics, selectedStartDate, selectedEndDate);

    renderSalesKPIs(aggregatedSales);
    renderSalesSummaryTable(aggregatedSales, totalInvestment);
    renderSalesFunnelChart(aggregatedSales);
    
    const aggregatedUtmData = aggregateSalesByUtm(salesMetrics, selectedStartDate, selectedEndDate);
    renderSalesByUtmTable(aggregatedUtmData);
}

/**
 * Calculates aggregated sales metrics from a list of sales metrics,
 * filtering by date range on the client side.
 * @param metrics An array of SalesMetric objects.
 * @param startDate The start of the date range for filtering.
 * @param endDate The end of the date range for filtering.
 * @returns An AggregatedSalesMetrics object.
 */
function calculateAggregatedSalesMetrics(
    metrics: SalesMetric[],
    startDate: string | null,
    endDate: string | null
): AggregatedSalesMetrics {
    const checkDateInRange = (date: string | null): boolean => {
        if (!date) return false;
        // If no date range is selected, count all events.
        if (!startDate || !endDate) return true;
        // Check if the event date is within the selected range.
        return date >= startDate && date <= endDate;
    };

    return metrics.reduce((acc, metric) => {
        if (checkDateInRange(metric.mql_date)) {
            acc.mql += 1;
        }
        if (checkDateInRange(metric.sal_date)) {
            acc.sal += 1;
        }
        if (checkDateInRange(metric.sql_date)) {
            acc.sql += 1;
        }
        if (checkDateInRange(metric.sale_date)) {
            acc.sales += 1;
        }
        return acc;
    }, { mql: 0, sal: 0, sql: 0, sales: 0 });
}


/**
 * Renders the four main global KPI cards for the Sales tab.
 * @param aggregatedMetrics Aggregated sales metrics.
 */
function renderSalesKPIs(aggregatedMetrics: AggregatedSalesMetrics): void {
    const mqlsEl = document.querySelector('#sales-mqls .global-kpi-value');
    const salsEl = document.querySelector('#sales-sals .global-kpi-value');
    const sqlsEl = document.querySelector('#sales-sqls .global-kpi-value');
    const salesEl = document.querySelector('#sales-sales .global-kpi-value');

    if (mqlsEl) mqlsEl.textContent = formatNumber(aggregatedMetrics.mql);
    if (salsEl) salsEl.textContent = formatNumber(aggregatedMetrics.sal);
    if (sqlsEl) sqlsEl.textContent = formatNumber(aggregatedMetrics.sql);
    if (salesEl) salesEl.textContent = formatNumber(aggregatedMetrics.sales);
}

/**
 * Renders the main sales summary table.
 * @param aggregatedMetrics Aggregated sales metrics.
 * @param totalInvestment Total investment from campaigns for cost calculation.
 */
function renderSalesSummaryTable(aggregatedMetrics: AggregatedSalesMetrics, totalInvestment: number): void {
    const tableBody = document.querySelector('#salesSummaryTable tbody') as HTMLTableSectionElement | null;
    if (!tableBody) return;

    tableBody.innerHTML = ''; // Clear previous data

    const metricsToShow = [
        { label: 'MQLs', value: aggregatedMetrics.mql },
        { label: 'SALs', value: aggregatedMetrics.sal },
        { label: 'SQLs', value: aggregatedMetrics.sql },
        { label: 'Vendas', value: aggregatedMetrics.sales },
    ];

    metricsToShow.forEach(metric => {
        const row = tableBody.insertRow();
        const costPerMetric = metric.value > 0 ? totalInvestment / metric.value : 0;

        row.insertCell().textContent = metric.label;
        row.insertCell().textContent = formatNumber(metric.value);
        row.insertCell().textContent = formatCurrency(costPerMetric);
    });
}

/**
 * Renders a visual sales funnel chart.
 * @param aggregatedMetrics Aggregated sales metrics.
 */
function renderSalesFunnelChart(aggregatedMetrics: AggregatedSalesMetrics): void {
    const funnelContainer = document.getElementById('salesFunnelChart');
    if (!funnelContainer) return;

    funnelContainer.innerHTML = ''; // Clear previous chart

    const stages = [
        { label: 'MQLs', value: aggregatedMetrics.mql },
        { label: 'SALs', value: aggregatedMetrics.sal },
        { label: 'SQLs', value: aggregatedMetrics.sql },
        { label: 'Vendas', value: aggregatedMetrics.sales },
    ];

    const maxVal = Math.max(...stages.map(s => s.value), 1); // Avoid division by zero

    if (stages.every(s => s.value === 0)) {
         funnelContainer.innerHTML = '<p style="text-align: center; color: var(--text-color-secondary);">Sem dados para exibir o funil.</p>';
        return;
    }

    stages.forEach(stage => {
        if (stage.value > 0) {
            // New width calculation: 30% base width + 70% proportional width
            // This ensures even small value bars are wide enough to read.
            const baseWidthPercent = 30;
            const proportionalWidthPercent = 70;
            const percentageWidth = baseWidthPercent + (stage.value / maxVal) * proportionalWidthPercent;

            const stageEl = document.createElement('div');
            stageEl.className = 'funnel-stage';
            stageEl.style.width = `${percentageWidth}%`;
            stageEl.style.marginLeft = 'auto';
            stageEl.style.marginRight = 'auto';

            stageEl.innerHTML = `
                <span class="funnel-stage-label">${stage.label}</span>
                <div class="funnel-stage-value">${formatNumber(stage.value)}</div>
            `;
            funnelContainer.appendChild(stageEl);
        }
    });
}

/**
 * Aggregates sales metrics by unique UTM combinations for the given date range.
 * @param salesMetrics The raw sales metrics data.
 * @param startDate The start of the date range for filtering.
 * @param endDate The end of the date range for filtering.
 * @returns An array of aggregated UTM performance data.
 */
function aggregateSalesByUtm(salesMetrics: SalesMetric[], startDate: string | null, endDate: string | null): AggregatedUtmSalesMetrics[] {
    const utmAggregates: Map<string, AggregatedUtmSalesMetrics> = new Map();

    const checkDateInRange = (date: string | null): boolean => {
        if (!date) return false;
        if (!startDate || !endDate) return true; // If no range, count all
        return date >= startDate && date <= endDate;
    };

    salesMetrics.forEach(metric => {
        const source = metric.utm_source || '–';
        const medium = metric.utm_medium || '–';
        const campaign = metric.utm_campaign || '–';
        const term = metric.utm_term || '–';
        
        const key = `${source}|${medium}|${campaign}|${term}`;

        if (!utmAggregates.has(key)) {
            utmAggregates.set(key, { source, medium, campaign, term, mql: 0, sal: 0, sql: 0, sales: 0 });
        }

        const entry = utmAggregates.get(key)!;

        if (checkDateInRange(metric.mql_date)) entry.mql++;
        if (checkDateInRange(metric.sal_date)) entry.sal++;
        if (checkDateInRange(metric.sql_date)) entry.sql++;
        if (checkDateInRange(metric.sale_date)) entry.sales++;
    });

    // Return only the entries that have at least one event
    return Array.from(utmAggregates.values())
        .filter(utm => utm.mql > 0 || utm.sal > 0 || utm.sql > 0 || utm.sales > 0);
}


/**
 * Renders a table detailing aggregated funnel metrics per UTM combination.
 * @param aggregatedData The aggregated UTM performance data.
 */
function renderSalesByUtmTable(aggregatedData: AggregatedUtmSalesMetrics[]): void {
    const tableBody = document.querySelector('#salesUtmTable tbody') as HTMLTableSectionElement | null;
    if (!tableBody) return;

    tableBody.innerHTML = ''; // Clear previous data

    if (aggregatedData.length === 0) {
        const row = tableBody.insertRow();
        const cell = row.insertCell();
        cell.colSpan = 8;
        cell.textContent = 'Nenhuma métrica de funil com UTMs encontrada no período selecionado.';
        cell.style.textAlign = 'center';
        return;
    }

    // Sort by MQLs descending as a default sort
    const sortedData = aggregatedData.sort((a, b) => b.mql - a.mql);

    sortedData.forEach(utmGroup => {
        const row = tableBody.insertRow();
        row.insertCell().textContent = utmGroup.source;
        row.insertCell().textContent = utmGroup.medium;
        row.insertCell().textContent = utmGroup.campaign;
        row.insertCell().textContent = utmGroup.term;
        row.insertCell().textContent = formatNumber(utmGroup.mql);
        row.insertCell().textContent = formatNumber(utmGroup.sal);
        row.insertCell().textContent = formatNumber(utmGroup.sql);
        row.insertCell().textContent = formatNumber(utmGroup.sales);
    });
}