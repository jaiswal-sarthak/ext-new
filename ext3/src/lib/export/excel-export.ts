/**
 * Excel Export using SheetJS
 */

import * as XLSX from 'xlsx';
import { ScrapedData } from '../store/scraper-store';
import { sanitizeFilename } from '../../utils/data-cleaning';
import { cleanScrapedData } from '../../utils/data-cleaner';
import { generateFilename } from './json-export';

export function exportToExcel(data: ScrapedData, filename?: string): void {
    // Clean data before export
    const cleanedData = cleanScrapedData(data);
    const workbook = XLSX.utils.book_new();

    // Add tables as separate sheets
    if (cleanedData.tables.length > 0) {
        cleanedData.tables.forEach((table, index) => {
            const wsData: any[][] = [];

            if (table.headers.length > 0) {
                wsData.push(table.headers);
            }

            wsData.push(...table.rows);

            const ws = XLSX.utils.aoa_to_sheet(wsData);
            XLSX.utils.book_append_sheet(workbook, ws, `Table ${index + 1}`);
        });
    }

    // Add grids as sheets
    if (cleanedData.grids.length > 0) {
        cleanedData.grids.forEach((grid, index) => {
            if (grid.items.length > 0) {
                const ws = XLSX.utils.json_to_sheet(grid.items);
                XLSX.utils.book_append_sheet(workbook, ws, `Grid ${index + 1}`);
            }
        });
    }

    // Add lists as a sheet
    if (cleanedData.lists.length > 0) {
        const listData: any[][] = [['Type', 'Items']];
        cleanedData.lists.forEach(list => {
            list.items.forEach(item => {
                listData.push([list.type, item]);
            });
        });

        const ws = XLSX.utils.aoa_to_sheet(listData);
        XLSX.utils.book_append_sheet(workbook, ws, 'Lists');
    }

    // Add metadata sheet
    const metadataData = [
        ['Property', 'Value'],
        ['URL', cleanedData.metadata.url],
        ['Title', cleanedData.metadata.title || ''],
        ['Description', cleanedData.metadata.description || ''],
        ['Timestamp', new Date(cleanedData.metadata.timestamp).toISOString()],
    ];

    const metaWs = XLSX.utils.aoa_to_sheet(metadataData);
    XLSX.utils.book_append_sheet(workbook, metaWs, 'Metadata');

    // Generate Excel file
    const excelBuffer = XLSX.write(workbook, { bookType: 'xlsx', type: 'array' });
    const blob = new Blob([excelBuffer], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || generateFilename(cleanedData, 'xlsx');
    a.click();

    URL.revokeObjectURL(url);
}
