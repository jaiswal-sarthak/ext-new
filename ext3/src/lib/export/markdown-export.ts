/**
 * Markdown Export
 */

import { ScrapedData } from '../store/scraper-store';
import { sanitizeFilename } from '../../utils/data-cleaning';
import { cleanScrapedData } from '../../utils/data-cleaner';
import { generateFilename } from './json-export';

export function exportToMarkdown(data: ScrapedData, filename?: string): void {
    // Clean data before export
    const cleanedData = cleanScrapedData(data);
    const markdown = convertToMarkdown(cleanedData);
    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8;' });

    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename || generateFilename(cleanedData, 'md');
    a.click();

    URL.revokeObjectURL(url);
}

function convertToMarkdown(data: ScrapedData): string {
    const sections: string[] = [];

    // Title and metadata
    sections.push(`# ${data.metadata.title || 'Scraped Data'}\n`);
    sections.push(`**URL:** ${data.metadata.url}\n`);
    sections.push(`**Date:** ${new Date(data.metadata.timestamp).toLocaleString()}\n`);

    if (data.metadata.description) {
        sections.push(`\n${data.metadata.description}\n`);
    }

    sections.push('\n---\n');

    // Tables
    if (data.tables.length > 0) {
        sections.push('\n## Tables\n');
        data.tables.forEach((table, index) => {
            sections.push(`\n### Table ${index + 1}\n`);
            sections.push(tableToMarkdown(table));
        });
    }

    // Grids
    if (data.grids.length > 0) {
        sections.push('\n## Grid Data\n');
        data.grids.forEach((grid, index) => {
            sections.push(`\n### Grid ${index + 1}\n`);
            if (grid.items.length > 0) {
                sections.push(gridToMarkdown(grid.items));
            }
        });
    }

    // Lists
    if (data.lists.length > 0) {
        sections.push('\n## Lists\n');
        data.lists.forEach((list, index) => {
            sections.push(`\n### List ${index + 1} (${list.type})\n`);
            list.items.forEach(item => {
                sections.push(`${list.type === 'ordered' ? '1.' : '-'} ${item}\n`);
            });
        });
    }

    // Text content
    if (data.text.length > 0) {
        sections.push('\n## Text Content\n');
        data.text.forEach(text => {
            sections.push(`\n${text}\n`);
        });
    }

    // Images
    if (data.images.length > 0) {
        sections.push('\n## Images\n');
        data.images.forEach((image, index) => {
            sections.push(`\n![${image.alt || `Image ${index + 1}`}](${image.src})\n`);
        });
    }

    // Links
    if (data.links.length > 0) {
        sections.push('\n## Links\n');
        data.links.forEach(link => {
            sections.push(`- [${link.text || link.href}](${link.href})\n`);
        });
    }

    return sections.join('');
}

function tableToMarkdown(table: { headers: string[]; rows: string[][] }): string {
    const lines: string[] = [];

    // Headers
    if (table.headers.length > 0) {
        lines.push(`| ${table.headers.join(' | ')} |`);
        lines.push(`| ${table.headers.map(() => '---').join(' | ')} |`);
    }

    // Rows
    table.rows.forEach(row => {
        lines.push(`| ${row.join(' | ')} |`);
    });

    return lines.join('\n') + '\n';
}

function gridToMarkdown(items: any[]): string {
    if (items.length === 0) return '';

    // Convert grid items to table
    const headers = Object.keys(items[0]);
    const lines: string[] = [];

    lines.push(`| ${headers.join(' | ')} |`);
    lines.push(`| ${headers.map(() => '---').join(' | ')} |`);

    items.forEach(item => {
        const row = headers.map(header => String(item[header] || ''));
        lines.push(`| ${row.join(' | ')} |`);
    });

    return lines.join('\n') + '\n';
}

export function copyMarkdownToClipboard(data: ScrapedData): Promise<void> {
    const cleanedData = cleanScrapedData(data);
    const markdown = convertToMarkdown(cleanedData);
    return navigator.clipboard.writeText(markdown);
}
