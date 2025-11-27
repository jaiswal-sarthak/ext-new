/**
 * CSV Export
 */

import { ScrapedData } from '../store/scraper-store';
import { sanitizeFilename } from '../../utils/data-cleaning';
import { cleanScrapedData } from '../../utils/data-cleaner';
import { generateFilename } from './json-export';

export function exportToCSV(data: ScrapedData, filename?: string): void {
    // Clean data before export
    const cleanedData = cleanScrapedData(data);
    const csv = convertToCSV(cleanedData);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || generateFilename(cleanedData, 'csv');
    a.click();

    URL.revokeObjectURL(url);
}

function convertToCSV(data: ScrapedData): string {
    const rows: string[][] = [];

    // Export tables
    if (data.tables.length > 0) {
        data.tables.forEach((table, index) => {
            if (index > 0) rows.push([]); // Empty row between tables

            if (table.headers.length > 0) {
                rows.push(table.headers);
            }

            rows.push(...table.rows);
        });
    }

    // Export grids as CSV
    if (data.grids.length > 0 && rows.length === 0) {
        const grid = data.grids[0];
        if (grid.items.length > 0) {
            // Extract headers from first item
            const headers = Object.keys(grid.items[0]);
            rows.push(headers);

            // Add data rows
            grid.items.forEach(item => {
                const row = headers.map(header => String(item[header] || ''));
                rows.push(row);
            });
        }
    }

    // Export lists as single column
    if (data.lists.length > 0 && rows.length === 0) {
        rows.push(['Items']);
        data.lists.forEach(list => {
            list.items.forEach(item => {
                rows.push([item]);
            });
        });
    }

    // Convert to CSV string
    return rows.map(row =>
        row.map(cell => escapeCSVCell(cell)).join(',')
    ).join('\n');
}

function escapeCSVCell(cell: string): string {
    // Escape quotes and wrap in quotes if contains comma, quote, or newline
    if (cell.includes(',') || cell.includes('"') || cell.includes('\n')) {
        return `"${cell.replace(/"/g, '""')}"`;
    }
    return cell;
}

export function copyCSVToClipboard(data: ScrapedData): Promise<void> {
    const cleanedData = cleanScrapedData(data);
    const csv = convertToCSV(cleanedData);
    return navigator.clipboard.writeText(csv);
}
