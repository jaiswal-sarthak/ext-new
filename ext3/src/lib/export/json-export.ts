/**
 * JSON Export
 */

import { ScrapedData } from '../store/scraper-store';
import { sanitizeFilename } from '../../utils/data-cleaning';
import { cleanScrapedData } from '../../utils/data-cleaner';

export function exportToJSON(data: ScrapedData, filename?: string): void {
    // Clean data before export
    const cleanedData = cleanScrapedData(data);
    const jsonString = JSON.stringify(cleanedData, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || generateFilename(data, 'json');
    a.click();

    URL.revokeObjectURL(url);
}

export function copyJSONToClipboard(data: ScrapedData): Promise<void> {
    const jsonString = JSON.stringify(data, null, 2);
    return navigator.clipboard.writeText(jsonString);
}

function generateFilename(data: ScrapedData, extension: string): string {
    const title = data.metadata.title || 'scraped-data';
    const timestamp = new Date().toISOString().split('T')[0];
    return sanitizeFilename(`${title}-${timestamp}.${extension}`);
}

export { generateFilename };
