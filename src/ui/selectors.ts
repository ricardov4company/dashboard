/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { selectedClientId } from '../state';
import { Client } from '../types';

/**
 * Populates the client selector dropdown with a list of clients.
 * @param clientSelectElement The <select> element for clients.
 * @param clients An array of Client objects.
 */
export function populateClientSelector(clientSelectElement: HTMLSelectElement | null, clients: Client[]): void {
  if (!clientSelectElement) return;
  
  clientSelectElement.innerHTML = '';

  const allOption = document.createElement('option');
  allOption.value = 'all';
  allOption.textContent = 'Todos os Clientes';
  clientSelectElement.appendChild(allOption);

  clients.forEach(client => {
    const option = document.createElement('option');
    option.value = client.id;
    option.textContent = client.name;
    clientSelectElement.appendChild(option);
  });
  
  // Set the initial value from the state
  clientSelectElement.value = selectedClientId;
}

/**
 * Populates the date range preset selector with predefined options.
 * @param dateRangePresetSelectElement The <select> element for date presets.
 */
export function populateDatePresets(dateRangePresetSelectElement: HTMLSelectElement | null): void {
    if (!dateRangePresetSelectElement) return;
    
    dateRangePresetSelectElement.innerHTML = ''; 

    const presets = [
        { value: 'allTime', text: 'Todo o Período (Padrão)' },
        { value: 'last30days', text: 'Últimos 30 Dias' },
        { value: 'currentPeriod', text: 'Este Mês (até hoje)' },
        { value: 'yesterday', text: 'Ontem' },
        { value: 'last7days', text: 'Últimos 7 Dias' },
        { value: 'thisMonthFull', text: 'Este Mês (completo)' },
        { value: 'lastMonthFull', text: 'Mês Passado (completo)' },
        { value: 'custom', text: 'Personalizado' }
    ];

    presets.forEach(preset => {
        const option = document.createElement('option');
        option.value = preset.value;
        option.textContent = preset.text;
        dateRangePresetSelectElement.appendChild(option);
    });
}
