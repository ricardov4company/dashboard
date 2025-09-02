/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { updateDashboardData } from "../dashboard";
import { selectedEndDate, selectedStartDate, setSelectedDates } from "../state";
import { formatDateToISO, formatShortDate } from "../utils";

// --- Calendar State & DOM Elements ---
let isCustomCalendarOpen = false;
let currentCalendarViewDate: Date = new Date();
let tempRangeStart: string | null = null;
let tempRangeEnd: string | null = null;

let customDateRangeTriggerBtnElement: HTMLButtonElement | null;
let customDateRangeTriggerTextElement: HTMLElement | null;
let customCalendarPopoverElement: HTMLElement | null;
let calendarMonthYearElement: HTMLElement | null;
let calendarDaysGridElement: HTMLElement | null;

/**
 * Initializes the calendar by querying DOM elements and attaching event listeners.
 */
export function initCalendar(): void {
    // Query for elements once
    customDateRangeTriggerBtnElement = document.getElementById('customDateRangeTriggerBtn') as HTMLButtonElement;
    customDateRangeTriggerTextElement = document.getElementById('customDateRangeTriggerText') as HTMLElement;
    customCalendarPopoverElement = document.getElementById('customCalendarPopover') as HTMLElement;
    calendarMonthYearElement = document.getElementById('calendarMonthYear') as HTMLElement;
    calendarDaysGridElement = document.getElementById('calendarDaysGrid') as HTMLElement;
    const prevMonthBtnElement = document.getElementById('prevMonthBtn') as HTMLButtonElement;
    const nextMonthBtnElement = document.getElementById('nextMonthBtn') as HTMLButtonElement;
    const clearCustomDateBtnElement = document.getElementById('clearCustomDateBtn') as HTMLButtonElement;
    const applyCustomDateBtnElement = document.getElementById('applyCustomDateBtn') as HTMLButtonElement;

    // Attach event listeners
    customDateRangeTriggerBtnElement?.addEventListener('click', () => toggleCustomCalendar());
    prevMonthBtnElement?.addEventListener('click', () => {
        currentCalendarViewDate.setMonth(currentCalendarViewDate.getMonth() - 1);
        renderCustomDateRangeCalendar();
    });
    nextMonthBtnElement?.addEventListener('click', () => {
        currentCalendarViewDate.setMonth(currentCalendarViewDate.getMonth() + 1);
        renderCustomDateRangeCalendar();
    });
    clearCustomDateBtnElement?.addEventListener('click', clearCustomDateRange);
    applyCustomDateBtnElement?.addEventListener('click', applyCustomDateSelection);

    // Global click listener to close the popover
    document.addEventListener('click', (event) => {
        if (isCustomCalendarOpen && customCalendarPopoverElement && customDateRangeTriggerBtnElement) {
            const target = event.target as Node;
            if (!customCalendarPopoverElement.contains(target) && !customDateRangeTriggerBtnElement.contains(target)) {
                toggleCustomCalendar(false);
            }
        }
    });
}

/**
 * Toggles the visibility of the custom date range calendar.
 * @param show Optional boolean to force show/hide state.
 */
export function toggleCustomCalendar(show?: boolean) {
    isCustomCalendarOpen = show !== undefined ? show : !isCustomCalendarOpen;
    if (customCalendarPopoverElement) {
        if (isCustomCalendarOpen) {
            tempRangeStart = selectedStartDate;
            tempRangeEnd = selectedEndDate;
            currentCalendarViewDate = selectedStartDate ? new Date(selectedStartDate + 'T00:00:00') : new Date();
            currentCalendarViewDate.setDate(1);
            renderCustomDateRangeCalendar();
            customCalendarPopoverElement.removeAttribute('hidden');
            customDateRangeTriggerBtnElement?.setAttribute('aria-expanded', 'true');
        } else {
            customCalendarPopoverElement.setAttribute('hidden', 'true');
            customDateRangeTriggerBtnElement?.setAttribute('aria-expanded', 'false');
        }
    }
}

/**
 * Renders the days and header for the currently viewed month in the calendar.
 */
function renderCustomDateRangeCalendar() {
    if (!calendarMonthYearElement || !calendarDaysGridElement) return;

    const year = currentCalendarViewDate.getFullYear();
    const month = currentCalendarViewDate.getMonth();

    calendarMonthYearElement.textContent = currentCalendarViewDate.toLocaleString('pt-BR', { month: 'long', year: 'numeric' });
    calendarDaysGridElement.innerHTML = '';

    const firstDayOfMonth = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const startingDayOfWeek = (firstDayOfMonth === 0) ? 6 : firstDayOfMonth - 1;

    for (let i = 0; i < startingDayOfWeek; i++) {
        calendarDaysGridElement.insertAdjacentHTML('beforeend', '<div class="calendar-day disabled"></div>');
    }

    const todayISO = formatDateToISO(new Date());

    for (let day = 1; day <= daysInMonth; day++) {
        const dayCell = document.createElement('div');
        dayCell.classList.add('calendar-day');
        dayCell.textContent = day.toString();
        const currentDateObj = new Date(year, month, day);
        const currentDateISO = formatDateToISO(currentDateObj);
        dayCell.dataset.date = currentDateISO;

        if (currentDateISO === todayISO) dayCell.classList.add('today');

        if (tempRangeStart) {
            if (currentDateISO === tempRangeStart) dayCell.classList.add('day-temp-start');
            if (tempRangeEnd) {
                if (currentDateISO === tempRangeEnd) dayCell.classList.add('day-temp-end');
                const dTime = currentDateObj.getTime();
                const startTime = new Date(tempRangeStart + 'T00:00:00').getTime();
                const endTime = new Date(tempRangeEnd + 'T00:00:00').getTime();
                if (dTime > Math.min(startTime, endTime) && dTime < Math.max(startTime, endTime)) {
                    dayCell.classList.add('day-in-temp-range');
                }
                if (tempRangeStart === tempRangeEnd && currentDateISO === tempRangeStart) {
                    dayCell.classList.remove('day-temp-end', 'day-in-temp-range');
                }
            }
        }

        dayCell.addEventListener('click', (event) => {
            event.stopPropagation();
            handleCalendarDayClick(currentDateISO);
        });
        calendarDaysGridElement.appendChild(dayCell);
    }
}

/**
 * Handles the logic when a user clicks on a day in the calendar.
 * @param dateISO The ISO string of the clicked date.
 */
function handleCalendarDayClick(dateISO: string) {
    if (!tempRangeStart || tempRangeEnd) {
        tempRangeStart = dateISO;
        tempRangeEnd = null;
    } else {
        if (new Date(dateISO) < new Date(tempRangeStart)) {
            tempRangeEnd = tempRangeStart;
            tempRangeStart = dateISO;
        } else {
            tempRangeEnd = dateISO;
        }
    }
    renderCustomDateRangeCalendar();
}

/**
 * Applies the selected temporary date range and updates the dashboard.
 */
async function applyCustomDateSelection() {
    let finalStartDate = selectedStartDate;
    let finalEndDate = selectedEndDate;

    if (tempRangeStart && tempRangeEnd) {
        finalStartDate = tempRangeStart;
        finalEndDate = tempRangeEnd;
    } else if (tempRangeStart) {
        finalStartDate = tempRangeStart;
        finalEndDate = tempRangeStart;
    } else {
        finalStartDate = null;
        finalEndDate = null;
    }
    
    setSelectedDates(finalStartDate, finalEndDate);
    
    const dateRangePresetSelectElement = document.getElementById('dateRangePresetSelect') as HTMLSelectElement | null;
    if (dateRangePresetSelectElement) dateRangePresetSelectElement.value = 'custom';
    
    toggleCustomCalendar(false);
    await updateDashboardData();
}

/**
 * Clears the temporary date selection in the calendar.
 */
function clearCustomDateRange() {
    tempRangeStart = null;
    tempRangeEnd = null;
    setSelectedDates(null, null);
    renderCustomDateRangeCalendar();
    updateCustomDateRangeTriggerText();
}

/**
 * Updates the text on the date range trigger button.
 */
export function updateCustomDateRangeTriggerText() {
    if (customDateRangeTriggerTextElement) {
        if (selectedStartDate && selectedEndDate) {
            if (selectedStartDate === selectedEndDate) {
                customDateRangeTriggerTextElement.textContent = formatShortDate(selectedStartDate);
            } else {
                customDateRangeTriggerTextElement.textContent = `${formatShortDate(selectedStartDate)} - ${formatShortDate(selectedEndDate)}`;
            }
        } else {
            customDateRangeTriggerTextElement.textContent = 'Todo o Período';
        }
    }
}

/**
 * Sets the main start and end dates based on a preset value.
 * @param presetValue The value of the selected preset.
 * @returns True if dates were changed and an update is needed, false otherwise.
 */
export function setDatesFromPreset(presetValue: string): boolean {
    const today = new Date();
    let newStartDate: Date | null = null;
    let newEndDate: Date | null = null;

    switch (presetValue) {
        case 'allTime':
            setSelectedDates(null, null);
            updateCustomDateRangeTriggerText();
            return true;
        case 'currentPeriod':
            newStartDate = new Date(today.getFullYear(), today.getMonth(), 1);
            newEndDate = today;
            break;
        case 'yesterday':
            newStartDate = new Date();
            newStartDate.setDate(today.getDate() - 1);
            newEndDate = newStartDate;
            break;
        case 'last7days':
            newEndDate = today;
            newStartDate = new Date();
            newStartDate.setDate(today.getDate() - 6);
            break;
        case 'last30days':
            newEndDate = today;
            newStartDate = new Date();
            newStartDate.setDate(today.getDate() - 29);
            break;
        case 'thisMonthFull':
            newStartDate = new Date(today.getFullYear(), today.getMonth(), 1);
            newEndDate = new Date(today.getFullYear(), today.getMonth() + 1, 0);
            break;
        case 'lastMonthFull':
            newStartDate = new Date(today.getFullYear(), today.getMonth() - 1, 1);
            newEndDate = new Date(today.getFullYear(), today.getMonth(), 0);
            break;
        case 'custom':
            toggleCustomCalendar(true);
            return false;
        default:
            return false;
    }

    if (newStartDate && newEndDate) {
        setSelectedDates(formatDateToISO(newStartDate), formatDateToISO(newEndDate));
        updateCustomDateRangeTriggerText();
        toggleCustomCalendar(false);
        return true;
    }
    return false;
}
