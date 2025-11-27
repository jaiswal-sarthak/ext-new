/**
 * Service Worker - Background script
 * Handles CDP scraping and background tasks
 */

import { CDPScraper, isCDPAvailable } from '../lib/scrapers/cdp-scraper';
import { ScrapedData } from '../lib/store/scraper-store';

// Listen for messages
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.type === 'START_CDP_SCRAPING') {
        handleCDPScraping(message.tabId)
            .then(data => sendResponse({ success: true, data }))
            .catch(error => sendResponse({ success: false, error: error.message }));
        return true; // Keep channel open
    }

    if (message.type === 'CHECK_CDP_AVAILABLE') {
        isCDPAvailable(message.tabId)
            .then(available => sendResponse({ available }))
            .catch(() => sendResponse({ available: false }));
        return true;
    }
});

async function handleCDPScraping(tabId: number): Promise<ScrapedData> {
    const scraper = new CDPScraper(tabId);
    return await scraper.scrape();
}

// Handle extension installation
chrome.runtime.onInstalled.addListener((details) => {
    if (details.reason === 'install') {
        console.log('Smart Web Scraper installed');
        // Open options page on first install
        chrome.runtime.openOptionsPage();
    }
});

// Handle extension icon click
chrome.action.onClicked.addListener((tab) => {
    // Popup will handle this, but we can add additional logic here if needed
    console.log('Extension icon clicked on tab:', tab.id);
});

console.log('Smart Web Scraper service worker loaded');
