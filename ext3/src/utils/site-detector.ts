/**
 * Site Detector - Identifies website type for optimized scraping
 */

export type SiteType = 'amazon' | 'ebay' | 'walmart' | 'youtube' | 'generic';

export interface SiteSelectors {
    productContainer: string[];
    productTitle: string[];
    productPrice: string[];
    productRating: string[];
    productImage: string[];
    productLink: string[];
}

export function detectSiteType(url: string): SiteType {
    const hostname = new URL(url).hostname.toLowerCase();

    if (hostname.includes('amazon.')) return 'amazon';
    if (hostname.includes('ebay.')) return 'ebay';
    if (hostname.includes('walmart.')) return 'walmart';
    if (hostname.includes('youtube.')) return 'youtube';

    return 'generic';
}

export function getProductSelectors(siteType: SiteType): SiteSelectors {
    const selectors: Record<SiteType, SiteSelectors> = {
        amazon: {
            productContainer: [
                '[data-component-type="s-search-result"]',
                '.s-result-item[data-asin]',
                '.puis-card-container',
                '[data-cel-widget*="search_result"]'
            ],
            productTitle: [
                'h2 a span',
                '.a-size-medium.a-text-normal',
                '.a-size-base-plus'
            ],
            productPrice: [
                '.a-price-whole',
                '.a-price .a-offscreen',
                '[data-a-color="price"] .a-offscreen'
            ],
            productRating: [
                '.a-icon-star-small .a-icon-alt',
                '[aria-label*="out of 5 stars"]'
            ],
            productImage: [
                '.s-image',
                'img[data-image-latency="s-product-image"]'
            ],
            productLink: [
                'h2 a.a-link-normal',
                '.a-link-normal.s-no-outline'
            ]
        },
        ebay: {
            productContainer: [
                '.s-item',
                '[data-view="mi:1686|iid:1"]'
            ],
            productTitle: [
                '.s-item__title',
                'h3.s-item__title'
            ],
            productPrice: [
                '.s-item__price'
            ],
            productRating: [
                '.x-star-rating'
            ],
            productImage: [
                '.s-item__image-img'
            ],
            productLink: [
                '.s-item__link'
            ]
        },
        walmart: {
            productContainer: [
                '[data-item-id]',
                '[data-testid="list-view"]'
            ],
            productTitle: [
                '[data-automation-id="product-title"]'
            ],
            productPrice: [
                '[data-automation-id="product-price"]'
            ],
            productRating: [
                '[data-testid="rating-stars"]'
            ],
            productImage: [
                '[data-testid="productTileImage"]'
            ],
            productLink: [
                'a[link-identifier]'
            ]
        },
        youtube: {
            productContainer: ['ytd-video-renderer', 'ytd-grid-video-renderer'],
            productTitle: ['#video-title'],
            productPrice: [],
            productRating: [],
            productImage: ['img#img'],
            productLink: ['a#video-title']
        },
        generic: {
            productContainer: [
                '[class*="product"]',
                '[class*="item"]',
                '[data-product]'
            ],
            productTitle: [
                '[class*="title"]',
                '[class*="name"]',
                'h2',
                'h3'
            ],
            productPrice: [
                '[class*="price"]',
                '[class*="cost"]'
            ],
            productRating: [
                '[class*="rating"]',
                '[class*="star"]'
            ],
            productImage: [
                'img[class*="product"]',
                'img[class*="item"]'
            ],
            productLink: [
                'a[href*="product"]',
                'a[href*="item"]'
            ]
        }
    };

    return selectors[siteType];
}

export function isAdElement(element: Element): boolean {
    const adIndicators = [
        'sponsored',
        'advertisement',
        'ad-',
        'advert',
        'promo',
        'banner'
    ];

    const classList = (typeof element.className === 'string' ? element.className : '').toLowerCase();
    const id = element.id.toLowerCase();
    const ariaLabel = element.getAttribute('aria-label')?.toLowerCase() || '';

    return adIndicators.some(indicator =>
        classList.includes(indicator) ||
        id.includes(indicator) ||
        ariaLabel.includes(indicator)
    );
}

export function isNavigationElement(element: Element): boolean {
    const navIndicators = [
        'nav',
        'menu',
        'header',
        'footer',
        'sidebar',
        'breadcrumb'
    ];

    const tagName = element.tagName.toLowerCase();
    const classList = (typeof element.className === 'string' ? element.className : '').toLowerCase();
    const role = element.getAttribute('role')?.toLowerCase() || '';

    return navIndicators.some(indicator =>
        tagName === indicator ||
        classList.includes(indicator) ||
        role.includes(indicator)
    );
}
