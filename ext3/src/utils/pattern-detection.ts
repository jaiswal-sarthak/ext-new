/**
 * Pattern detection utilities for identifying repeating structures
 */

import { getElementContext, isVisible, findSimilarElements } from './element-utils';

export interface Pattern {
    elements: Element[];
    commonClasses: string[];
    commonTag: string;
    confidence: number;
}

export function detectRepeatingPatterns(container: Element | Document = document): Pattern[] {
    const patterns: Pattern[] = [];
    const visited = new Set<Element>();

    // Find all potential container elements
    const containers = container.querySelectorAll('div, ul, ol, section, article');

    containers.forEach(cont => {
        if (visited.has(cont)) return;

        const children = Array.from(cont.children).filter(isVisible);
        if (children.length < 3) return; // Need at least 3 items for a pattern

        // Group children by tag and classes
        const groups = new Map<string, Element[]>();

        children.forEach(child => {
            const context = getElementContext(child);
            const key = `${context.tag}:${context.classes.sort().join(',')}`;

            if (!groups.has(key)) {
                groups.set(key, []);
            }
            groups.get(key)!.push(child);
        });

        // Find groups with repeating elements
        groups.forEach((elements, key) => {
            if (elements.length >= 3) {
                const [tag, classes] = key.split(':');
                const commonClasses = classes ? classes.split(',') : [];

                // Calculate confidence based on similarity
                const confidence = calculatePatternConfidence(elements);

                if (confidence > 0.6) {
                    patterns.push({
                        elements,
                        commonClasses,
                        commonTag: tag,
                        confidence,
                    });

                    elements.forEach(el => visited.add(el));
                }
            }
        });
    });

    // Sort by confidence
    return patterns.sort((a, b) => b.confidence - a.confidence);
}

function calculatePatternConfidence(elements: Element[]): number {
    if (elements.length === 0) return 0;

    // Check structural similarity
    const structures = elements.map(el => {
        const childTags = Array.from(el.children).map(c => c.tagName).join(',');
        const childCount = el.children.length;
        return `${childTags}:${childCount}`;
    });

    const uniqueStructures = new Set(structures);
    const structuralSimilarity = 1 - (uniqueStructures.size - 1) / elements.length;

    // Check size similarity
    const sizes = elements.map(el => {
        const rect = el.getBoundingClientRect();
        return rect.width * rect.height;
    });

    const avgSize = sizes.reduce((a, b) => a + b, 0) / sizes.length;
    const sizeVariance = sizes.reduce((acc, size) => {
        return acc + Math.abs(size - avgSize) / avgSize;
    }, 0) / sizes.length;

    const sizeSimilarity = Math.max(0, 1 - sizeVariance);

    return (structuralSimilarity * 0.7 + sizeSimilarity * 0.3);
}

export function detectTableStructure(element: Element): boolean {
    // Check if it's an actual table
    if (element.tagName === 'TABLE') return true;

    // Check for table-like div structures
    const rows = element.querySelectorAll('[class*="row"], [class*="tr"]');
    const cells = element.querySelectorAll('[class*="cell"], [class*="td"], [class*="col"]');

    return rows.length >= 2 && cells.length >= rows.length * 2;
}

export function detectGridLayout(element: Element): boolean {
    const children = Array.from(element.children).filter(isVisible);
    if (children.length < 4) return false;

    // Check if children have similar dimensions and are arranged in a grid
    const rects = children.map(child => child.getBoundingClientRect());

    // Check for consistent widths
    const widths = rects.map(r => r.width);
    const avgWidth = widths.reduce((a, b) => a + b, 0) / widths.length;
    const widthVariance = widths.reduce((acc, w) => acc + Math.abs(w - avgWidth), 0) / widths.length;

    // Check for grid-like positioning
    const tops = [...new Set(rects.map(r => Math.round(r.top / 10) * 10))];
    const lefts = [...new Set(rects.map(r => Math.round(r.left / 10) * 10))];

    return widthVariance < avgWidth * 0.2 && tops.length >= 2 && lefts.length >= 2;
}

export function detectListStructure(element: Element): boolean {
    if (element.tagName === 'UL' || element.tagName === 'OL') return true;

    const children = Array.from(element.children).filter(isVisible);
    if (children.length < 3) return false;

    // Check if children are list items or similar
    const listItemTags = children.filter(child =>
        child.tagName === 'LI' ||
        child.className.includes('item') ||
        child.className.includes('list')
    );

    return listItemTags.length / children.length > 0.8;
}
