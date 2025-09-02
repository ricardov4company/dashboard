/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// This file centralizes the Supabase client configuration.

const { createClient } = (window as any).supabase;

const SUPABASE_URL = 'https://rtwhdubzhrnmhvjhfjve.supabase.co';
const SUPABASE_ANON_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InJ0d2hkdWJ6aHJubWh2amhmanZlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NTMyOTUwNTUsImV4cCI6MjA2ODg3MTA1NX0.VaPR7qjPsD5XDjhLeVihInEwBpjjf5jKYRVCP3SiPbc';

if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
    throw new Error("Supabase URL and Key must be defined.");
}

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
