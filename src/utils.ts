/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Formats a number as a BRL currency string.
 * @param value The number to format.
 * @returns A formatted currency string (e.g., "R$ 1.234,56").
 */
export function formatCurrency(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

/**
 * Formats a number with locale-specific thousands separators.
 * @param value The number to format.
 * @returns A formatted number string (e.g., "1.234").
 */
export function formatNumber(value: number): string {
  return value.toLocaleString('pt-BR');
}

/**
 * Formats a number as a percentage string with two decimal places.
 * @param value The number to format (e.g., 5.25 for 5.25%).
 * @returns A formatted percentage string (e.g., "5,25%").
 */
export function formatPercentage(value: number): string {
    return value.toLocaleString('pt-BR', { style: 'decimal', minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '%';
}

/**
 * Formats a Date object into a YYYY-MM-DD string.
 * @param date The Date object to format.
 * @returns A date string in YYYY-MM-DD format.
 */
export function formatDateToISO(date: Date): string {
    const year = date.getFullYear();
    const month = (date.getMonth() + 1).toString().padStart(2, '0');
    const day = date.getDate().toString().padStart(2, '0');
    return `${year}-${month}-${day}`;
}

/**
 * Formats an ISO date string (YYYY-MM-DD) into a DD/MM/YYYY string.
 * @param isoDate The date string to format.
 * @returns A formatted date string in DD/MM/YYYY format.
 */
export function formatShortDate(isoDate: string | null): string {
    if (!isoDate) return '';
    // Create date as UTC to avoid timezone shifts from the YYYY-MM-DD string
    const date = new Date(isoDate + 'T00:00:00');
    return date.toLocaleDateString('pt-BR', { day: '2-digit', month: '2-digit', year: 'numeric' });
}
