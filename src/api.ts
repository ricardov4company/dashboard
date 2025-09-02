/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { supabase } from './config';
import { Client, CampaignMetric, SalesMetric } from './types';

/**
 * Fetches the list of clients from the Supabase 'clients' table.
 * @returns A promise that resolves to an array of Client objects.
 */
export async function loadClientsFromSupabase(): Promise<Client[]> {
  console.log('Attempting to load clients from Supabase...');
  const { data, error } = await supabase
    .from('clients')
    .select('id, name, google_ads_account_id, meta_ads_account_id');

  if (error) {
    console.error('Error loading clients from Supabase:', error);
    alert(`Erro ao carregar clientes: ${error.message}`);
    return [];
  }
  
  console.log('Clients loaded from Supabase:', data);
  const loadedClients = data || [];
  // Sort clients alphabetically by name
  loadedClients.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR', { sensitivity: 'base' }));
  return loadedClients;
}

/**
 * Fetches campaign metrics from Supabase based on client, platform, and date range.
 * @param clientId The ID of the client to fetch metrics for ('all' for all clients).
 * @param platformFilter Optional platform filter ('Google' or 'Meta').
 * @param startDate Optional start date for the data range (YYYY-MM-DD).
 * @param endDate Optional end date for the data range (YYYY-MM-DD).
 * @returns A promise that resolves to an array of CampaignMetric objects.
 */
export async function fetchCampaignMetricsForClient(
    clientId: string, 
    platformFilter?: 'Google' | 'Meta',
    startDate?: string | null,
    endDate?: string | null
): Promise<CampaignMetric[]> {
  let query = supabase.from('campaign_metrics').select('*');
  
  if (clientId !== 'all') {
    query = query.eq('client_id', clientId);
  }
  if (platformFilter) {
    query = query.eq('campaign_platform_id', platformFilter);
  }
  if (startDate) {
    query = query.gte('date', startDate);
  }
  if (endDate) {
    query = query.lte('date', endDate);
  }

  const { data, error } = await query;

  // --- Debugging Log ---
  console.groupCollapsed(`[Debug] Fetching Campaign Metrics from Supabase @ ${new Date().toLocaleTimeString()}`);
  console.log('Query Parameters:', { clientId, platformFilter, startDate, endDate });
  if (error) {
    console.error('Supabase returned an error:', error);
    alert(`Error fetching data from Supabase: ${error.message}. Check developer console (F12) for more details.`);
  } else {
    console.log(`Supabase returned ${data?.length ?? 0} rows.`);
    if (data && data.length > 0) {
      console.log('Sample of first data row:', data[0]);
    } else if (data) {
      console.warn('Query was successful but returned no data. Check filters (client, dates) and RLS policies.');
    }
  }
  console.groupEnd();
  // --- End Debugging Log ---

  if (error) {
    return [];
  }
  return data || [];
}


/**
 * Fetches sales metrics from Supabase based on client and date range.
 * @param clientId The ID of the client to fetch metrics for ('all' for all clients).
 * @param startDate Optional start date for the data range (YYYY-MM-DD). Not used in query.
 * @param endDate Optional end date for the data range (YYYY-MM-DD). Not used in query.
 * @returns A promise that resolves to an array of SalesMetric objects.
 */
export async function fetchSalesMetricsForClient(
    clientId: string, 
    startDate?: string | null,
    endDate?: string | null
): Promise<SalesMetric[]> {
  // Assuming the table is named 'sales_metrics'
  // Explicitly map the 'sol_date' column from the DB to 'sal_date' for the app
  let query = supabase.from('sales_metrics').select('*, sal_date:sol_date');
  
  if (clientId !== 'all') {
    query = query.eq('client_id', clientId);
  }
  
  // Date filtering is now handled on the client-side during aggregation.
  // This is because each sales metric (MQL, SAL, etc.) has its own date column,
  // and we need to count events within the date range regardless of when the lead was created.
  // A complex OR query would be needed, which is simpler to handle in the app logic.

  const { data, error } = await query;
  
  // Basic console logging for debugging
  console.log('Fetching Sales Metrics:', { clientId, startDate, endDate, data, error });

  if (error) {
    console.error('Error fetching sales metrics:', error);
    // Non-blocking, return empty array if there's an error
    return [];
  }
  return data || [];
}