/**
 * DOM Scraper - Default extraction engine
 * Extracts data from visible DOM elements
 */

import { ScrapedData } from '../store/scraper-store';
import {
    extractText,
    extractImages,
    extractLinks,
    isVisible,
} from '../../utils/element-utils';
import {
    detectRepeatingPatterns,
    detectTableStructure,
    detectGridLayout,
    detectListStructure,
} from '../../utils/pattern-detection';
import {
    cleanText,
    extractPrice,
    extractRating,
    deduplicateArray,
} from '../../utils/data-cleaning';
import { detectSiteType, getProductSelectors, isAdElement, isNavigationElement } from '../../utils/site-detector';

export class DOMScraper {
    private container: Element | Document;
    private siteType: ReturnType<typeof detectSiteType>;

    constructor(container: Element | Document = document) {
        this.container = container;
        this.siteType = detectSiteType(window.location.href);
    }

    async scrape(): Promise<ScrapedData> {
        const data: ScrapedData = {
            tables: [],
            lists: [],
            grids: [],
            text: [],
            images: [],
            links: [],
            media: [],
            metadata: {
                url: window.location.href,
                timestamp: Date.now(),
            },
        };

        // Extract metadata
        data.metadata.title = document.title;
        const metaDescription = document.querySelector('meta[name="description"]');
        if (metaDescription) {
            data.metadata.description = metaDescription.getAttribute('content') || undefined;
        }

        // Extract tables
        data.tables = this.extractTables();

        // Extract lists
        data.lists = this.extractLists();

        // Extract grids/cards
        if (this.siteType === 'amazon' || this.siteType === 'ebay' || this.siteType === 'walmart') {
            data.grids = this.extractECommerceProducts();
        } else {
            data.grids = this.extractGrids();
        }

        // Extract text
        data.text = this.extractMainText();

        // Extract images
        data.images = extractImages(this.container);

        // Extract links
        data.links = extractLinks(this.container);

        // Extract media (videos and audio)
        data.media = this.extractMedia();

        return data;
    }

    private extractTables(): ScrapedData['tables'] {
        const tables: ScrapedData['tables'] = [];

        // Extract HTML tables
        const htmlTables = this.container.querySelectorAll('table');
        htmlTables.forEach(table => {
            if (!isVisible(table)) return;

            const tableData = this.parseHTMLTable(table);
            if (tableData) tables.push(tableData);
        });

        // Detect table-like structures
        const allElements = this.container.querySelectorAll('div, section, article');
        allElements.forEach(element => {
            if (!isVisible(element)) return;
            if (detectTableStructure(element)) {
                const tableData = this.parseTableLikeStructure(element);
                if (tableData) tables.push(tableData);
            }
        });

        return tables;
    }

    private parseHTMLTable(table: HTMLTableElement): { headers: string[]; rows: string[][] } | null {
        const headers: string[] = [];
        const rows: string[][] = [];

        // Extract headers
        const headerCells = table.querySelectorAll('thead th, thead td, tr:first-child th');
        if (headerCells.length > 0) {
            headerCells.forEach(cell => {
                headers.push(cleanText(extractText(cell)));
            });
        }

        // Extract rows
        const bodyRows = table.querySelectorAll('tbody tr, tr');
        bodyRows.forEach((row, index) => {
            // Skip header row if no thead
            if (index === 0 && headerCells.length === 0) {
                const cells = row.querySelectorAll('th, td');
                cells.forEach(cell => {
                    headers.push(cleanText(extractText(cell)));
                });
                return;
            }

            const cells = row.querySelectorAll('td, th');
            const rowData: string[] = [];
            cells.forEach(cell => {
                rowData.push(cleanText(extractText(cell)));
            });

            if (rowData.length > 0) {
                rows.push(rowData);
            }
        });

        if (rows.length === 0) return null;

        return { headers, rows };
    }

    private parseTableLikeStructure(element: Element): { headers: string[]; rows: string[][] } | null {
        const rows: string[][] = [];
        const rowElements = element.querySelectorAll('[class*="row"], [class*="tr"]');

        rowElements.forEach(row => {
            const cells = row.querySelectorAll('[class*="cell"], [class*="td"], [class*="col"]');
            const rowData: string[] = [];

            cells.forEach(cell => {
                rowData.push(cleanText(extractText(cell)));
            });

            if (rowData.length > 0) {
                rows.push(rowData);
            }
        });

        if (rows.length < 2) return null;

        // Use first row as headers
        const headers = rows.shift() || [];

        return { headers, rows };
    }

    private extractLists(): ScrapedData['lists'] {
        const lists: ScrapedData['lists'] = [];

        // Extract HTML lists
        const ulElements = this.container.querySelectorAll('ul');
        ulElements.forEach(ul => {
            if (!isVisible(ul)) return;

            const items = Array.from(ul.querySelectorAll('li'))
                .filter(isVisible)
                .map(li => cleanText(extractText(li)));

            if (items.length > 0) {
                lists.push({ type: 'unordered', items });
            }
        });

        const olElements = this.container.querySelectorAll('ol');
        olElements.forEach(ol => {
            if (!isVisible(ol)) return;

            const items = Array.from(ol.querySelectorAll('li'))
                .filter(isVisible)
                .map(li => cleanText(extractText(li)));

            if (items.length > 0) {
                lists.push({ type: 'ordered', items });
            }
        });

        // Detect list-like structures
        const allElements = this.container.querySelectorAll('div, section, article');
        allElements.forEach(element => {
            if (!isVisible(element)) return;
            if (detectListStructure(element)) {
                const items = Array.from(element.children)
                    .filter(isVisible)
                    .map(child => cleanText(extractText(child)));

                if (items.length > 0) {
                    lists.push({ type: 'unordered', items });
                }
            }
        });

        return lists;
    }

    private extractGrids(): ScrapedData['grids'] {
        const grids: ScrapedData['grids'] = [];

        // Detect repeating patterns
        const patterns = detectRepeatingPatterns(this.container);

        patterns.forEach(pattern => {
            if (pattern.elements.length < 3) return;

            // Check if it's a grid layout
            const container = pattern.elements[0].parentElement;
            if (!container || !detectGridLayout(container)) return;

            const items = pattern.elements.map(element => {
                const item: any = {};

                // Extract text content
                const text = cleanText(extractText(element));
                if (text) item.text = text;

                // Try to extract structured data
                const title = element.querySelector('[class*="title"], [class*="name"], h1, h2, h3, h4');
                if (title) item.title = cleanText(extractText(title));

                const description = element.querySelector('[class*="desc"], [class*="summary"], p');
                if (description) item.description = cleanText(extractText(description));

                const image = element.querySelector('img');
                if (image) item.image = image.src;

                const link = element.querySelector('a');
                if (link) item.link = (link as HTMLAnchorElement).href;

                // Try to extract price
                const priceElement = element.querySelector('[class*="price"], [class*="cost"]');
                if (priceElement) {
                    const price = extractPrice(extractText(priceElement));
                    if (price) item.price = price;
                }

                // Try to extract rating
                const ratingElement = element.querySelector('[class*="rating"], [class*="star"]');
                if (ratingElement) {
                    const rating = extractRating(extractText(ratingElement));
                    if (rating) item.rating = rating;
                }

                return item;
            });

            if (items.length > 0) {
                grids.push({ items });
            }
        });

        return grids;
    }

    private extractECommerceProducts(): ScrapedData['grids'] {
        const grids: ScrapedData['grids'] = [];
        const selectors = getProductSelectors(this.siteType);

        // Find all product containers
        let productElements: Element[] = [];
        for (const selector of selectors.productContainer) {
            const elements = Array.from(this.container.querySelectorAll(selector));
            if (elements.length > 0) {
                productElements = elements;
                break;
            }
        }

        // Filter out ads and navigation
        productElements = productElements.filter(el =>
            isVisible(el) && !isAdElement(el) && !isNavigationElement(el)
        );

        if (productElements.length === 0) {
            // Fallback to generic extraction
            return this.extractGrids();
        }

        const items = productElements.map(element => {
            const item: any = {};

            // Extract title
            for (const selector of selectors.productTitle) {
                const titleEl = element.querySelector(selector);
                if (titleEl) {
                    item.title = cleanText(extractText(titleEl));
                    break;
                }
            }

            // Extract price
            for (const selector of selectors.productPrice) {
                const priceEl = element.querySelector(selector);
                if (priceEl) {
                    const priceText = extractText(priceEl);
                    const price = extractPrice(priceText);
                    if (price) {
                        item.price = price;
                        break;
                    }
                }
            }

            // Extract rating
            for (const selector of selectors.productRating) {
                const ratingEl = element.querySelector(selector);
                if (ratingEl) {
                    const ratingText = ratingEl.getAttribute('aria-label') || extractText(ratingEl);
                    const rating = extractRating(ratingText);
                    if (rating) {
                        item.rating = rating;
                        break;
                    }
                }
            }

            // Extract image (handle lazy loading)
            for (const selector of selectors.productImage) {
                const imgEl = element.querySelector(selector) as HTMLImageElement;
                if (imgEl) {
                    // Check for lazy-loaded images
                    const src = imgEl.src ||
                        imgEl.getAttribute('data-src') ||
                        imgEl.getAttribute('data-lazy-src') ||
                        imgEl.getAttribute('data-image-src');
                    if (src && !src.includes('data:image')) {
                        item.image = src;
                        break;
                    }
                }
            }

            // Extract link
            for (const selector of selectors.productLink) {
                const linkEl = element.querySelector(selector) as HTMLAnchorElement;
                if (linkEl && linkEl.href) {
                    item.link = linkEl.href;
                    break;
                }
            }

            // Extract ASIN for Amazon
            if (this.siteType === 'amazon') {
                const asin = element.getAttribute('data-asin');
                if (asin) item.asin = asin;
            }

            return item;
        }).filter(item =>
            // Only include items with at least title or price
            (item.title || item.price) && Object.keys(item).length >= 2
        );

        if (items.length > 0) {
            grids.push({ items });
        }

        return grids;
    }

    private extractMainText(): string[] {
        const textElements: string[] = [];

        // Extract from main content areas
        const mainSelectors = [
            'main',
            'article',
            '[role="main"]',
            '#content',
            '.content',
            '#main',
            '.main',
        ];

        for (const selector of mainSelectors) {
            const main = this.container.querySelector(selector);
            if (main && isVisible(main)) {
                const paragraphs = main.querySelectorAll('p, h1, h2, h3, h4, h5, h6');
                paragraphs.forEach(p => {
                    if (isVisible(p)) {
                        const text = cleanText(extractText(p));
                        if (text.length > 20) {
                            textElements.push(text);
                        }
                    }
                });
                break;
            }
        }

        // If no main content found, extract from body
        if (textElements.length === 0) {
            const paragraphs = this.container.querySelectorAll('p, h1, h2, h3');
            paragraphs.forEach(p => {
                if (isVisible(p)) {
                    const text = cleanText(extractText(p));
                    if (text.length > 20) {
                        textElements.push(text);
                    }
                }
            });
        }

        return deduplicateArray(textElements);
    }

    private extractMedia(): ScrapedData['media'] {
        const media: ScrapedData['media'] = [];

        // Extract video elements
        const videos = this.container.querySelectorAll('video');
        videos.forEach(video => {
            if (!isVisible(video)) return;

            const sources = video.querySelectorAll('source');
            const src = video.src || (sources.length > 0 ? sources[0].src : '');

            if (src) {
                media.push({
                    type: 'video',
                    src,
                    poster: video.poster || undefined,
                    duration: video.duration && !isNaN(video.duration) ? video.duration : undefined,
                });
            }
        });

        // Extract audio elements
        const audios = this.container.querySelectorAll('audio');
        audios.forEach(audio => {
            if (!isVisible(audio)) return;

            const sources = audio.querySelectorAll('source');
            const src = audio.src || (sources.length > 0 ? sources[0].src : '');

            if (src) {
                media.push({
                    type: 'audio',
                    src,
                    duration: audio.duration && !isNaN(audio.duration) ? audio.duration : undefined,
                });
            }
        });

        // Extract embedded videos (YouTube, Vimeo, etc.)
        const iframes = this.container.querySelectorAll('iframe[src*="youtube"], iframe[src*="vimeo"], iframe[src*="dailymotion"]');
        iframes.forEach(iframe => {
            if (!isVisible(iframe)) return;
            const src = (iframe as HTMLIFrameElement).src;
            if (src) {
                media.push({
                    type: 'video',
                    src,
                });
            }
        });

        return media;
    }
}
