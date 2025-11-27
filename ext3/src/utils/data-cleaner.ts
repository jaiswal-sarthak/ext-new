/**
 * Data Cleaner - Removes garbage data and improves quality
 */

import { ScrapedData } from '../lib/store/scraper-store';

export function cleanScrapedData(data: ScrapedData): ScrapedData {
    return {
        ...data,
        tables: cleanTables(data.tables),
        lists: cleanLists(data.lists),
        grids: cleanGrids(data.grids),
        text: cleanText(data.text),
        images: cleanImages(data.images),
        links: cleanLinks(data.links),
        media: data.media || [],
    };
}

function cleanTables(tables: ScrapedData['tables']): ScrapedData['tables'] {
    return tables
        .filter(table => table.rows.length > 0)
        .map(table => ({
            headers: table.headers.filter(h => h.trim().length > 0),
            rows: table.rows
                .filter(row => row.some(cell => cell.trim().length > 0))
                .map(row => row.map(cell => cell.trim()))
        }))
        .filter(table => table.rows.length > 0);
}

function cleanLists(lists: ScrapedData['lists']): ScrapedData['lists'] {
    return lists
        .map(list => ({
            ...list,
            items: list.items
                .filter(item => item.trim().length > 10) // Minimum meaningful length
                .filter(item => !isNavigationText(item))
                .map(item => item.trim())
        }))
        .filter(list => list.items.length > 0);
}

function cleanGrids(grids: ScrapedData['grids']): ScrapedData['grids'] {
    return grids
        .map(grid => ({
            items: grid.items
                .filter(item => {
                    // Must have at least a title or description
                    if (!item.title && !item.description) return false;

                    // Filter out sponsored/ad items
                    const title = (item.title || '').toLowerCase();
                    const desc = (item.description || '').toLowerCase();

                    if (title.includes('sponsored') || desc.includes('sponsored')) return false;
                    if (title.includes('advertisement') || desc.includes('advertisement')) return false;

                    // Must have at least 2 meaningful fields
                    const meaningfulFields = Object.entries(item)
                        .filter(([key, value]) =>
                            value &&
                            typeof value === 'string' &&
                            value.trim().length > 0
                        ).length;

                    return meaningfulFields >= 2;
                })
                .map(item => {
                    // Clean each field
                    const cleaned: any = {};
                    for (const [key, value] of Object.entries(item)) {
                        if (typeof value === 'string') {
                            cleaned[key] = value.trim();
                        } else {
                            cleaned[key] = value;
                        }
                    }
                    return cleaned;
                })
        }))
        .filter(grid => grid.items.length > 0);
}

function cleanText(text: string[]): string[] {
    return text
        .filter(t => {
            // Minimum length
            if (t.trim().length < 20) return false;

            // Not navigation
            if (isNavigationText(t)) return false;

            // Not cookie/privacy notices
            if (isCookieNotice(t)) return false;

            // Not just whitespace or special chars
            if (!/[a-zA-Z0-9]{10,}/.test(t)) return false;

            return true;
        })
        .map(t => t.trim())
        .filter((t, index, arr) => arr.indexOf(t) === index); // Remove duplicates
}

function cleanImages(images: ScrapedData['images']): ScrapedData['images'] {
    return images
        .filter(img => {
            // Must have valid src
            if (!img.src || img.src.length < 10) return false;

            // Filter out tracking pixels and tiny images
            if (img.src.includes('1x1') || img.src.includes('pixel')) return false;

            // Filter out data URIs that are too small (likely placeholders)
            if (img.src.startsWith('data:') && img.src.length < 100) return false;

            return true;
        })
        .filter((img, index, arr) =>
            // Remove duplicates by src
            arr.findIndex(i => i.src === img.src) === index
        );
}

function cleanLinks(links: ScrapedData['links']): ScrapedData['links'] {
    return links
        .filter(link => {
            // Must have valid href
            if (!link.href || link.href === '#' || link.href === 'javascript:void(0)') return false;

            // Must have text
            if (!link.text || link.text.trim().length < 2) return false;

            // Not navigation
            if (isNavigationText(link.text)) return false;

            return true;
        })
        .map(link => ({
            href: link.href.trim(),
            text: link.text.trim()
        }))
        .filter((link, index, arr) =>
            // Remove duplicates by href
            arr.findIndex(l => l.href === link.href) === index
        );
}

function isNavigationText(text: string): boolean {
    const navKeywords = [
        'home',
        'about',
        'contact',
        'privacy',
        'terms',
        'cookie',
        'sign in',
        'log in',
        'register',
        'cart',
        'checkout',
        'menu',
        'navigation',
        'skip to',
        'back to top',
        'previous',
        'next',
        'page',
        'search',
        'filter',
        'sort by'
    ];

    const lowerText = text.toLowerCase().trim();

    // Exact matches
    if (navKeywords.includes(lowerText)) return true;

    // Very short text that's likely navigation
    if (lowerText.length < 15 && navKeywords.some(kw => lowerText.includes(kw))) {
        return true;
    }

    return false;
}

function isCookieNotice(text: string): boolean {
    const cookieKeywords = [
        'cookie',
        'gdpr',
        'privacy policy',
        'we use cookies',
        'accept cookies',
        'manage preferences'
    ];

    const lowerText = text.toLowerCase();
    return cookieKeywords.some(kw => lowerText.includes(kw));
}

export { isNavigationText, isCookieNotice };
