/**
 * Data cleaning and normalization utilities
 */

export function cleanText(text: string): string {
    return text
        .trim()
        .replace(/\s+/g, ' ')
        .replace(/\n+/g, '\n')
        .replace(/\t+/g, ' ');
}

export function normalizeUrl(url: string, baseUrl?: string): string {
    try {
        if (url.startsWith('http://') || url.startsWith('https://')) {
            return url;
        }

        if (baseUrl) {
            return new URL(url, baseUrl).href;
        }

        return url;
    } catch {
        return url;
    }
}

export function extractPrice(text: string): string | null {
    // Match common price patterns
    const patterns = [
        /\$\s*(\d+(?:,\d{3})*(?:\.\d{2})?)/,
        /(\d+(?:,\d{3})*(?:\.\d{2})?)\s*(?:USD|EUR|GBP|INR)/i,
        /(?:Rs\.?|₹)\s*(\d+(?:,\d{3})*(?:\.\d{2})?)/,
        /(\d+(?:,\d{3})*(?:\.\d{2})?)/,
    ];

    for (const pattern of patterns) {
        const match = text.match(pattern);
        if (match) {
            return match[0].trim();
        }
    }

    return null;
}

export function extractRating(text: string): string | null {
    // Match rating patterns like "4.5", "4.5/5", "4.5 out of 5"
    const patterns = [
        /(\d+(?:\.\d+)?)\s*\/\s*5/,
        /(\d+(?:\.\d+)?)\s*out\s*of\s*5/i,
        /(\d+(?:\.\d+)?)\s*stars?/i,
        /(\d+(?:\.\d+)?)/,
    ];

    for (const pattern of patterns) {
        const match = text.match(pattern);
        if (match) {
            const rating = parseFloat(match[1]);
            if (rating >= 0 && rating <= 5) {
                return match[1];
            }
        }
    }

    return null;
}

export function deduplicateArray<T>(arr: T[], keyFn?: (item: T) => string): T[] {
    if (!keyFn) {
        return [...new Set(arr)];
    }

    const seen = new Set<string>();
    return arr.filter(item => {
        const key = keyFn(item);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
    });
}

export function groupByKey<T>(arr: T[], keyFn: (item: T) => string): Record<string, T[]> {
    return arr.reduce((acc, item) => {
        const key = keyFn(item);
        if (!acc[key]) acc[key] = [];
        acc[key].push(item);
        return acc;
    }, {} as Record<string, T[]>);
}

export function flattenObject(obj: any, prefix = ''): Record<string, any> {
    const flattened: Record<string, any> = {};

    for (const key in obj) {
        const value = obj[key];
        const newKey = prefix ? `${prefix}.${key}` : key;

        if (value && typeof value === 'object' && !Array.isArray(value)) {
            Object.assign(flattened, flattenObject(value, newKey));
        } else {
            flattened[newKey] = value;
        }
    }

    return flattened;
}

export function sanitizeFilename(filename: string): string {
    return filename
        .replace(/[^a-z0-9_\-\.]/gi, '_')
        .replace(/_{2,}/g, '_')
        .toLowerCase();
}

export function truncateText(text: string, maxLength: number): string {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength - 3) + '...';
}
