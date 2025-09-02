/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// This file contains all the TypeScript interfaces for the application.

export interface Client {
  id: string; // UUID from Supabase
  name: string;
  google_ads_account_id?: string;
  meta_ads_account_id?: string;
  created_at?: string;
  webhook_gchat?: string;
}

export interface CampaignMetric {
  id?: string; 
  client_id: string;
  created_at?: string;
  date: string; // YYYY-MM-DD
  campaign_platform_id: string; // e.g., 'Google' or 'Meta'
  impressions: number;
  clicks: number;
  cost: number;
  conversions: number;
  reach?: number;
  ctr?: number;
  cpc?: number;
  cpm?: number;
  cost_per_conversion?: number;
  cpa?: number;
  tax_conver?: number;
}

export interface SalesMetric {
  id?: string;
  client_id: string;
  created_at?: string;
  lead_id?: string;
  mql_date: string | null;
  sal_date: string | null;
  sql_date: string | null;
  sale_date: string | null;
  utm_source?: string | null;
  utm_medium?: string | null;
  utm_campaign?: string | null;
  utm_term?: string | null;
}

export interface PieChartDataItem {
    label: string;
    value: number;
    percentage: number;
    color: string;
}

export interface AggregatedMetrics {
    cost: number;
    conversions: number;
    clicks: number;
    impressions: number;
    reach: number;
}

export interface AggregatedSalesMetrics {
    mql: number;
    sal: number;
    sql: number;
    sales: number;
}

export interface AggregatedUtmSalesMetrics {
  source: string;
  medium: string;
  campaign: string;
  term: string;
  mql: number;
  sal: number;
  sql: number;
  sales: number;
}

export interface DailyCostPerConversionDataPoint {
    date: string; // YYYY-MM-DD
    googleCostPerConversion: number | null;
    metaCostPerConversion: number | null;
}

export interface SinglePlatformDailyCPVCDataPoint {
    date: string; // YYYY-MM-DD
    value: number | null;
}