/**
 * Content Script - Runs on web pages
 * Handles scraping commands from the popup
 */

import { DOMScraper } from '../lib/scrapers/dom-scraper';
import { getONNXDetector } from '../lib/scrapers/onnx-detector';
import { ScrapedData } from '../lib/store/scraper-store';

// Listen for messages from popup/background
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === 'START_SCRAPING') {
        handleScraping(message.config)
            .then(data => sendResponse({ success: true, data }))
            .catch(error => sendResponse({ success: false, error: error.message }));
        return true; // Keep channel open for async response
    }

    if (message.type === 'HIGHLIGHT_ELEMENT') {
        highlightElement(message.selector);
        sendResponse({ success: true });
    }

    if (message.type === 'REMOVE_HIGHLIGHTS') {
        removeHighlights();
        sendResponse({ success: true });
    }
});

async function handleScraping(config: any): Promise<ScrapedData> {
    try {
        // Show scraping overlay
        showScrapingOverlay();

        let data: ScrapedData;

        if (config.useSmartMode) {
            // Use ONNX detector for smart pattern detection
            const detector = await getONNXDetector();
            await detector.initialize();

            // Detect patterns first
            const patterns = await detector.detectPatterns();
            console.log('Detected patterns:', patterns);
        }

        // Use DOM scraper
        const scraper = new DOMScraper();
        data = await scraper.scrape();

        // Remove overlay
        removeScrapingOverlay();

        return data;
    } catch (error) {
        removeScrapingOverlay();
        throw error;
    }
}

function showScrapingOverlay(): void {
    const overlay = document.createElement('div');
    overlay.id = 'scraper-overlay';
    overlay.className = 'scraping-overlay';
    overlay.innerHTML = `
    <div style="background: white; padding: 30px; border-radius: 12px; text-align: center; box-shadow: 0 10px 40px rgba(0,0,0,0.3);">
      <div style="width: 50px; height: 50px; border: 4px solid #3b82f6; border-top-color: transparent; border-radius: 50%; animation: spin 1s linear infinite; margin: 0 auto 20px;"></div>
      <h2 style="margin: 0 0 10px; color: #1f2937; font-size: 20px;">Scraping Page...</h2>
      <p style="margin: 0; color: #6b7280; font-size: 14px;">Please wait while we extract data</p>
    </div>
    <style>
      @keyframes spin {
        to { transform: rotate(360deg); }
      }
    </style>
  `;
    document.body.appendChild(overlay);
}

function removeScrapingOverlay(): void {
    const overlay = document.getElementById('scraper-overlay');
    if (overlay) {
        overlay.remove();
    }
}

function highlightElement(selector: string): void {
    const element = document.querySelector(selector);
    if (element) {
        element.classList.add('element-highlight');
    }
}

function removeHighlights(): void {
    const highlighted = document.querySelectorAll('.element-highlight');
    highlighted.forEach(el => el.classList.remove('element-highlight'));
}

console.log('Smart Web Scraper content script loaded');
