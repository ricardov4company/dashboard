/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { loadClientsFromSupabase } from './src/api';
import { updateDashboardData } from './src/dashboard';
import { initCalendar, setDatesFromPreset, toggleCustomCalendar } from './src/ui/calendar';
import { populateClientSelector, populateDatePresets } from './src/ui/selectors';
import { setClients, setSelectedClientId } from './src/state';

// Polyfill for process.env
if (typeof process === 'undefined' || typeof process.env === 'undefined') {
    (window as any).process = { env: {} };
}

/**
 * Initializes the main application logic after the DOM is loaded.
 */
async function initializeApp() {
    // DOM Element References
    const clientSelectElement = document.getElementById('clientSelect') as HTMLSelectElement | null;
    const dateRangePresetSelectElement = document.getElementById('dateRangePresetSelect') as HTMLSelectElement | null;
    
    // Populate static UI elements
    populateDatePresets(dateRangePresetSelectElement);

    // Set initial date range and fetch initial data
    setDatesFromPreset('allTime'); // Default to 'All Time'
     if (dateRangePresetSelectElement) {
        dateRangePresetSelectElement.value = 'allTime';
    }

    // Load clients and populate the client selector
    const loadedClients = await loadClientsFromSupabase();
    setClients(loadedClients);

    if (clientSelectElement) {
        populateClientSelector(clientSelectElement, loadedClients);
        // Add event listener for client changes
        clientSelectElement.addEventListener('change', async (event) => {
            const newClientId = (event.target as HTMLSelectElement).value;
            setSelectedClientId(newClientId);
            await updateDashboardData();
        });
    }

    // Add event listener for date preset changes
    if (dateRangePresetSelectElement) {
        dateRangePresetSelectElement.addEventListener('change', async (event) => {
            const presetValue = (event.target as HTMLSelectElement).value;
            // setDatesFromPreset handles logic for custom calendar
            if (setDatesFromPreset(presetValue)) {
                await updateDashboardData();
            }
        });
    }

    // Initialize the custom calendar functionality
    initCalendar();

    // --- Tab Switching Logic ---
    const campaignsTabBtn = document.getElementById('campaignsTabBtn');
    const salesTabBtn = document.getElementById('salesTabBtn');
    const campaignsPanel = document.getElementById('campaignsPanel');
    const salesPanel = document.getElementById('salesPanel');

    const tabs = [
        { btn: campaignsTabBtn, panel: campaignsPanel },
        { btn: salesTabBtn, panel: salesPanel }
    ];

    tabs.forEach(tab => {
        tab.btn?.addEventListener('click', () => {
            // Deactivate all tabs and panels
            tabs.forEach(t => {
                t.btn?.classList.remove('active');
                t.btn?.setAttribute('aria-selected', 'false');
                t.panel?.classList.remove('active');
                t.panel?.setAttribute('hidden', 'true');
            });
            // Activate the clicked tab and its panel
            tab.btn?.classList.add('active');
            tab.btn?.setAttribute('aria-selected', 'true');
            tab.panel?.classList.add('active');
            tab.panel?.removeAttribute('hidden');
            
            // Redrawing charts when a tab becomes visible ensures they are sized correctly.
            // A simple way is to re-run the data update, which includes rendering.
            updateDashboardData();
        });
    });


    // Add a global resize listener to redraw charts
    window.addEventListener('resize', () => {
        updateDashboardData();
    });

    // Perform the initial data load for the dashboard
    await updateDashboardData();
}

// --- App Entry Point ---
document.addEventListener('DOMContentLoaded', initializeApp);