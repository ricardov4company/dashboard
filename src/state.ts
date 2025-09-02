/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Client } from "./types";

// This file acts as a simple, centralized state management module.

export let clients: Client[] = [];
export let selectedClientId: string = 'all'; // Default to 'all' clients
export let selectedStartDate: string | null = null; 
export let selectedEndDate: string | null = null;   

// --- State Mutators ---

export function setClients(newClients: Client[]): void {
    clients = newClients;
}

export function setSelectedClientId(newId: string): void {
    selectedClientId = newId;
}

export function setSelectedDates(newStartDate: string | null, newEndDate: string | null): void {
    selectedStartDate = newStartDate;
    selectedEndDate = newEndDate;
}
