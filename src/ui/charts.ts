/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { CampaignMetric, DailyCostPerConversionDataPoint, PieChartDataItem, SinglePlatformDailyCPVCDataPoint } from "../types";
import { formatCurrency, formatNumber, formatPercentage, formatShortDate } from "../utils";

const chartTooltipElement = document.getElementById('chartTooltip') as HTMLElement | null;

/**
 * Creates and renders a pie chart in the specified container.
 * @param containerId ID of the chart container element.
 * @param legendContainerId ID of the legend container element.
 * @param data Array of data items for the pie chart.
 * @param title Title of the chart for accessibility.
 */
export function createPieChart(containerId: string, legendContainerId: string, data: PieChartDataItem[], title: string): void {
    const chartContainer = document.getElementById(containerId);
    const legendContainer = document.getElementById(legendContainerId);
    if (!chartContainer || !legendContainer) return;
    
    chartContainer.innerHTML = '';
    legendContainer.innerHTML = '';

    if (data.every(item => item.value === 0)) {
        chartContainer.innerHTML = '<p style="text-align: center; color: var(--text-color-secondary);">Sem dados para exibir.</p>';
        return;
    }

    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    const chartSize = Math.min(chartContainer.offsetWidth, chartContainer.offsetHeight, 200);
    svg.setAttribute("width", chartSize.toString());
    svg.setAttribute("height", chartSize.toString());
    svg.setAttribute("viewBox", `0 0 ${chartSize} ${chartSize}`);
    svg.setAttribute("aria-label", title);
    svg.setAttribute("role", "img");

    const radius = chartSize / 2;
    const cx = radius;
    const cy = radius;
    let startAngle = -90;

    data.forEach(item => {
        if (item.value <= 0) return;
        const angle = item.percentage * 3.6;
        const endAngle = startAngle + angle;
        const x1 = cx + radius * Math.cos(Math.PI * startAngle / 180);
        const y1 = cy + radius * Math.sin(Math.PI * startAngle / 180);
        const x2 = cx + radius * Math.cos(Math.PI * endAngle / 180);
        const y2 = cy + radius * Math.sin(Math.PI * endAngle / 180);
        const largeArcFlag = angle > 180 ? 1 : 0;
        const pathData = `M ${cx},${cy} L ${x1},${y1} A ${radius},${radius} 0 ${largeArcFlag} 1 ${x2},${y2} Z`;

        const path = document.createElementNS(svgNS, "path");
        path.setAttribute("d", pathData);
        path.setAttribute("fill", item.color);
        path.setAttribute("aria-label", `${item.label}: ${formatNumber(item.value)} (${formatPercentage(item.percentage)})`);
        path.setAttribute("tabindex", "0");

        if (chartTooltipElement) {
            const showTooltip = (event: MouseEvent | FocusEvent) => {
                const targetElement = event.target as SVGPathElement;
                const valueFormatter = containerId.toLowerCase().includes('investment') ? formatCurrency : formatNumber;
                chartTooltipElement.innerHTML = `<strong>${item.label}</strong><br>${valueFormatter(item.value)} (${formatPercentage(item.percentage)})`;
                chartTooltipElement.style.opacity = '1';
                const rect = targetElement.getBoundingClientRect();
                chartTooltipElement.style.left = `${rect.left + window.scrollX + rect.width / 2}px`;
                chartTooltipElement.style.top = `${rect.top + window.scrollY}px`;
            };
            const hideTooltip = () => { chartTooltipElement.style.opacity = '0'; };

            path.addEventListener('mousemove', showTooltip);
            path.addEventListener('focus', showTooltip);
            path.addEventListener('mouseleave', hideTooltip);
            path.addEventListener('blur', hideTooltip);
        }

        svg.appendChild(path);
        startAngle = endAngle;

        const legendItem = document.createElement('div');
        legendItem.className = 'legend-item';
        legendItem.innerHTML = `<span class="legend-color-box" style="background-color: ${item.color};"></span><span class="legend-label">${item.label}: ${formatPercentage(item.percentage)}</span>`;
        legendContainer.appendChild(legendItem);
    });
    chartContainer.appendChild(svg);
}

/**
 * Renders a line chart for daily cost per conversion for a single platform.
 * @param data Array of daily data points.
 * @param containerId ID of the chart container.
 * @param legendContainerId ID of the legend container.
 * @param lineColor Color of the line and points.
 * @param platformName Name of the platform for titles and tooltips.
 */
export function renderSinglePlatformDailyCPVCChart(data: SinglePlatformDailyCPVCDataPoint[], containerId: string, legendContainerId: string, lineColor: string, platformName: string): void {
    const chartContainer = document.getElementById(containerId);
    const legendContainer = document.getElementById(legendContainerId);
    if (!chartContainer || !legendContainer) return;

    chartContainer.innerHTML = '';
    legendContainer.innerHTML = '';

    const validDataPoints = data.filter(d => d.value !== null && isFinite(d.value));

    if (validDataPoints.length === 0) {
        chartContainer.innerHTML = `<p style="text-align: center; color: var(--text-color-secondary); padding-top: 20px;">Sem dados de custo por conversão para ${platformName}.</p>`;
        return;
    }

    const svgNS = "http://www.w3.org/2000/svg";
    const svg = document.createElementNS(svgNS, "svg");
    const { width, height } = chartContainer.getBoundingClientRect();
    svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
    svg.setAttribute("aria-label", `Gráfico de Custo por Conversão Diário para ${platformName}`);

    const margin = { top: 20, right: 30, bottom: 50, left: 70 };
    const chartWidth = width - margin.left - margin.right;
    const chartHeight = height - margin.top - margin.bottom;

    const allDates = validDataPoints.map(d => new Date(d.date + 'T00:00:00'));
    const xScale = (date: Date) => {
        if (allDates.length <= 1) return margin.left + chartWidth / 2;
        const timeDomain = allDates[allDates.length - 1].getTime() - allDates[0].getTime();
        return margin.left + ((date.getTime() - allDates[0].getTime()) / timeDomain) * chartWidth;
    };
    
    const maxYValue = Math.max(...validDataPoints.map(d => d.value as number), 1);
    const yScale = (value: number) => margin.top + chartHeight - (value / maxYValue) * chartHeight;

    // Draw Axes and Gridlines
    drawAxes(svg, svgNS, { xScale, yScale, margin, chartWidth, chartHeight, validDataPoints, maxYValue });
    
    // Draw Line and Points
    if (validDataPoints.length > 0) {
        const linePath = document.createElementNS(svgNS, "path");
        const pathData = validDataPoints.map((d, i) => {
            const x = xScale(new Date(d.date + 'T00:00:00'));
            const y = yScale(d.value as number);
            return `${i === 0 ? 'M' : 'L'} ${x.toFixed(2)},${y.toFixed(2)}`;
        }).join(' ');

        linePath.setAttribute("d", pathData);
        linePath.setAttribute("class", "line-path");
        linePath.setAttribute("stroke", lineColor);
        svg.appendChild(linePath);

        validDataPoints.forEach(d => {
            const x = xScale(new Date(d.date + 'T00:00:00'));
            const y = yScale(d.value as number);
            const point = document.createElementNS(svgNS, "circle");
            point.setAttribute("cx", x.toFixed(2));
            point.setAttribute("cy", y.toFixed(2));
            point.setAttribute("r", "4");
            point.setAttribute("fill", lineColor);
            point.setAttribute("class", "data-point");
            point.setAttribute("tabindex", "0");
            point.setAttribute("aria-label", `${platformName} - ${formatShortDate(d.date)}: Custo por Conversão ${formatCurrency(d.value as number)}`);
            
            if (chartTooltipElement) {
                const showTooltip = (event: MouseEvent | FocusEvent) => {
                    const rect = point.getBoundingClientRect();
                    chartTooltipElement.innerHTML = `<strong>${platformName} - ${formatShortDate(d.date)}</strong><br>Custo por Conversão: ${formatCurrency(d.value as number)}`;
                    chartTooltipElement.style.opacity = '1';
                    chartTooltipElement.style.left = `${rect.left + window.scrollX + rect.width / 2}px`;
                    chartTooltipElement.style.top = `${rect.top + window.scrollY}px`;
                };
                 const hideTooltip = () => { chartTooltipElement.style.opacity = '0'; };
                 point.addEventListener('mousemove', showTooltip);
                 point.addEventListener('focus', showTooltip);
                 point.addEventListener('mouseleave', hideTooltip);
                 point.addEventListener('blur', hideTooltip);
            }
            svg.appendChild(point);
        });
    }
    
    chartContainer.appendChild(svg);
    legendContainer.innerHTML = `<div class="legend-item"><span class="legend-color-box" style="background-color: ${lineColor};"></span><span class="legend-label">${platformName}</span></div>`;
}

/**
 * Helper function to draw axes for the line chart.
 */
function drawAxes(svg: SVGElement, svgNS: string, { xScale, yScale, margin, chartWidth, chartHeight, validDataPoints, maxYValue }: any) {
    const xAxisGroup = document.createElementNS(svgNS, "g");
    xAxisGroup.setAttribute("class", "axis x-axis");
    xAxisGroup.setAttribute("transform", `translate(0, ${margin.top + chartHeight})`);
    
    const numTicksX = Math.min(validDataPoints.length, 5);
    if (validDataPoints.length > 0) {
        for (let i = 0; i < numTicksX; i++) {
            const tickIndex = validDataPoints.length === 1 ? 0 : Math.floor(i * (validDataPoints.length - 1) / (numTicksX - 1 || 1));
            const d = validDataPoints[tickIndex];
            const x = xScale(new Date(d.date + 'T00:00:00'));
            const tickLabel = document.createElementNS(svgNS, "text");
            tickLabel.setAttribute("x", x.toString());
            tickLabel.setAttribute("y", "20");
            tickLabel.setAttribute("text-anchor", "middle");
            tickLabel.textContent = formatShortDate(d.date).substring(0, 5);
            xAxisGroup.appendChild(tickLabel);
        }
    }
    svg.appendChild(xAxisGroup);
    
    const yAxisGroup = document.createElementNS(svgNS, "g");
    yAxisGroup.setAttribute("class", "axis y-axis");
    yAxisGroup.setAttribute("transform", `translate(${margin.left}, 0)`);

    const numTicksY = 5;
    for (let i = 0; i <= numTicksY; i++) {
        const value = (maxYValue / numTicksY) * i;
        const y = yScale(value);
        const tickLabel = document.createElementNS(svgNS, "text");
        tickLabel.setAttribute("x", "-10");
        tickLabel.setAttribute("y", (y + 4).toString());
        tickLabel.setAttribute("text-anchor", "end");
        tickLabel.textContent = formatCurrency(value).replace(/\sBRL$/, '');
        yAxisGroup.appendChild(tickLabel);

        const gridLine = document.createElementNS(svgNS, "line");
        gridLine.setAttribute("class", "grid-line");
        gridLine.setAttribute("x1", margin.left.toString());
        gridLine.setAttribute("x2", (margin.left + chartWidth).toString());
        gridLine.setAttribute("y1", y.toString());
        gridLine.setAttribute("y2", y.toString());
        svg.insertBefore(gridLine, xAxisGroup);
    }
    svg.appendChild(yAxisGroup);
}


/**
 * Processes raw campaign metrics to aggregate daily cost per conversion for each platform.
 * @param metrics An array of CampaignMetric objects.
 * @returns An array of DailyCostPerConversionDataPoint objects.
 */
export function processDailyCostPerConversionData(metrics: CampaignMetric[]): DailyCostPerConversionDataPoint[] {
    if (!metrics || metrics.length === 0) return [];

    const dailyAggregates: Map<string, {
        google: { cost: number; conversions: number };
        meta: { cost: number; conversions: number };
    }> = new Map();

    metrics.forEach(metric => {
        const date = metric.date;
        if (!dailyAggregates.has(date)) {
            dailyAggregates.set(date, {
                google: { cost: 0, conversions: 0 },
                meta: { cost: 0, conversions: 0 },
            });
        }
        const currentEntry = dailyAggregates.get(date)!;
        if (metric.campaign_platform_id === 'Google') {
            currentEntry.google.cost += metric.cost || 0;
            currentEntry.google.conversions += metric.conversions || 0;
        } else if (metric.campaign_platform_id === 'Meta') {
            currentEntry.meta.cost += metric.cost || 0;
            currentEntry.meta.conversions += metric.conversions || 0;
        }
    });

    return Array.from(dailyAggregates.entries())
        .map(([date, values]) => ({
            date: date,
            googleCostPerConversion: values.google.conversions > 0 ? values.google.cost / values.google.conversions : null,
            metaCostPerConversion: values.meta.conversions > 0 ? values.meta.cost / values.meta.conversions : null,
        }))
        .sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
}
