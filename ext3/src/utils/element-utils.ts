/**
 * Element utility functions for DOM analysis
 */

export function isVisible(element: Element): boolean {
    if (!(element instanceof HTMLElement)) return false;

    const style = window.getComputedStyle(element);
    return (
        style.display !== 'none' &&
        style.visibility !== 'hidden' &&
        style.opacity !== '0' &&
        element.offsetWidth > 0 &&
        element.offsetHeight > 0
    );
}

export function getElementDensity(element: Element): number {
    const text = element.textContent || '';
    const html = element.innerHTML || '';

    if (html.length === 0) return 0;
    return text.length / html.length;
}

export function getElementContext(element: Element): {
    tag: string;
    classes: string[];
    id: string;
    attributes: Record<string, string>;
} {
    return {
        tag: element.tagName.toLowerCase(),
        classes: Array.from(element.classList),
        id: element.id,
        attributes: Array.from(element.attributes).reduce((acc, attr) => {
            acc[attr.name] = attr.value;
            return acc;
        }, {} as Record<string, string>),
    };
}

export function extractText(element: Element): string {
    return (element.textContent || '').trim().replace(/\s+/g, ' ');
}

export function extractImages(container: Element | Document = document): Array<{
    src: string;
    alt?: string;
}> {
    const images = container.querySelectorAll('img');
    return Array.from(images)
        .filter(isVisible)
        .map(img => ({
            src: img.src,
            alt: img.alt || undefined,
        }))
        .filter(img => img.src && !img.src.startsWith('data:'));
}

export function extractLinks(container: Element | Document = document): Array<{
    href: string;
    text: string;
}> {
    const links = container.querySelectorAll('a[href]');
    return Array.from(links)
        .filter(isVisible)
        .map(link => ({
            href: (link as HTMLAnchorElement).href,
            text: extractText(link),
        }))
        .filter(link => link.href && !link.href.startsWith('javascript:'));
}

export function findSimilarElements(element: Element): Element[] {
    const parent = element.parentElement;
    if (!parent) return [];

    const siblings = Array.from(parent.children);
    const elementContext = getElementContext(element);

    return siblings.filter(sibling => {
        if (sibling === element) return false;
        const siblingContext = getElementContext(sibling);

        // Same tag and similar structure
        return (
            siblingContext.tag === elementContext.tag &&
            siblingContext.classes.some(c => elementContext.classes.includes(c))
        );
    });
}

export function getElementPath(element: Element): string {
    const path: string[] = [];
    let current: Element | null = element;

    while (current && current !== document.body) {
        let selector = current.tagName.toLowerCase();

        if (current.id) {
            selector += `#${current.id}`;
            path.unshift(selector);
            break;
        }

        if (current.className) {
            const classes = Array.from(current.classList).join('.');
            if (classes) selector += `.${classes}`;
        }

        path.unshift(selector);
        current = current.parentElement;
    }

    return path.join(' > ');
}
