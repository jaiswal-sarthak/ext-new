/**
 * CDP Scraper - Advanced scraping using Chrome DevTools Protocol
 * Handles dynamic content, network requests, and infinite scroll
 */

import { ScrapedData } from '../store/scraper-store';

export class CDPScraper {
    private tabId: number;
    private debuggerAttached: boolean = false;
    private networkData: any[] = [];

    constructor(tabId: number) {
        this.tabId = tabId;
    }

    async scrape(): Promise<ScrapedData> {
        try {
            // Attach debugger
            await this.attachDebugger();

            // Enable network domain
            await this.sendCommand('Network.enable');

            // Enable DOM domain
            await this.sendCommand('DOM.enable');

            // Listen for network responses
            this.setupNetworkListeners();

            // Wait for page to load
            await this.waitForPageLoad();

            // Handle infinite scroll
            await this.handleInfiniteScroll();

            // Collect network data
            await this.collectNetworkData();

            // Detach debugger
            await this.detachDebugger();

            // Combine with DOM scraping via content script
            const domData = await this.scrapeDOMFromContentScript();

            // Merge network data
            const enhancedData = this.mergeNetworkData(domData);

            return enhancedData;
        } catch (error) {
            console.error('CDP scraping failed:', error);
            // Fallback to DOM scraping via content script
            return await this.scrapeDOMFromContentScript();
        }
    }

    private async scrapeDOMFromContentScript(): Promise<ScrapedData> {
        return new Promise((resolve, reject) => {
            chrome.tabs.sendMessage(this.tabId, { type: 'START_SCRAPING', config: {} }, (response) => {
                if (chrome.runtime.lastError) {
                    console.warn('Failed to communicate with content script:', chrome.runtime.lastError);
                    // Return empty data structure if content script fails
                    resolve({
                        tables: [],
                        lists: [],
                        grids: [],
                        text: [],
                        images: [],
                        links: [],
                        media: [],
                        metadata: { url: '', timestamp: Date.now() }
                    });
                } else if (response && response.success) {
                    resolve(response.data);
                } else {
                    reject(new Error(response?.error || 'DOM scraping failed'));
                }
            });
        });
    }

    private async attachDebugger(): Promise<void> {
        return new Promise((resolve, reject) => {
            chrome.debugger.attach({ tabId: this.tabId }, '1.3', () => {
                if (chrome.runtime.lastError) {
                    reject(chrome.runtime.lastError);
                } else {
                    this.debuggerAttached = true;
                    resolve();
                }
            });
        });
    }

    private async detachDebugger(): Promise<void> {
        if (!this.debuggerAttached) return;

        return new Promise((resolve) => {
            chrome.debugger.detach({ tabId: this.tabId }, () => {
                this.debuggerAttached = false;
                resolve();
            });
        });
    }

    private async sendCommand(method: string, params?: any): Promise<any> {
        return new Promise((resolve, reject) => {
            chrome.debugger.sendCommand(
                { tabId: this.tabId },
                method,
                params || {},
                (result) => {
                    if (chrome.runtime.lastError) {
                        reject(chrome.runtime.lastError);
                    } else {
                        resolve(result);
                    }
                }
            );
        });
    }

    private setupNetworkListeners(): void {
        chrome.debugger.onEvent.addListener((source, method, params) => {
            if (source.tabId !== this.tabId) return;

            const eventParams = params as any;

            if (method === 'Network.responseReceived' && eventParams) {
                this.networkData.push({
                    type: 'response',
                    url: eventParams.response.url,
                    status: eventParams.response.status,
                    mimeType: eventParams.response.mimeType,
                    requestId: eventParams.requestId,
                });
            }

            if (method === 'Network.loadingFinished' && eventParams) {
                // Store request ID for later retrieval
                const requestId = eventParams.requestId;
                this.getResponseBody(requestId);
            }
        });
    }

    private async getResponseBody(requestId: string): Promise<void> {
        try {
            const response = await this.sendCommand('Network.getResponseBody', { requestId });

            if (response && response.body) {
                try {
                    const jsonData = JSON.parse(response.body);
                    this.networkData.push({
                        type: 'json',
                        requestId,
                        data: jsonData,
                    });
                } catch {
                    // Not JSON, ignore
                }
            }
        } catch {
            // Response body not available
        }
    }

    private async waitForPageLoad(): Promise<void> {
        return new Promise((resolve) => {
            setTimeout(resolve, 2000); // Wait 2 seconds for initial load
        });
    }

    private async handleInfiniteScroll(): Promise<void> {
        try {
            // Execute scroll script
            const scrollScript = `
        (async function() {
          const scrollHeight = document.documentElement.scrollHeight;
          const clientHeight = document.documentElement.clientHeight;
          const scrollSteps = 5;
          const stepSize = (scrollHeight - clientHeight) / scrollSteps;
          
          for (let i = 0; i < scrollSteps; i++) {
            window.scrollTo(0, stepSize * (i + 1));
            await new Promise(resolve => setTimeout(resolve, 500));
          }
          
          window.scrollTo(0, 0);
          return true;
        })();
      `;

            await this.sendCommand('Runtime.evaluate', {
                expression: scrollScript,
                awaitPromise: true,
            });

            // Wait for content to load
            await new Promise(resolve => setTimeout(resolve, 1000));
        } catch (error) {
            console.error('Infinite scroll handling failed:', error);
        }
    }

    private async collectNetworkData(): Promise<void> {
        // Wait a bit more for network requests to complete
        await new Promise(resolve => setTimeout(resolve, 1000));
    }

    private mergeNetworkData(domData: ScrapedData): ScrapedData {
        // Extract JSON data from network responses
        const jsonResponses = this.networkData.filter(item => item.type === 'json');

        if (jsonResponses.length > 0) {
            domData.raw = {
                networkData: jsonResponses.map(item => item.data),
            };
        }

        return domData;
    }
}

// Helper function to check if CDP is available
export async function isCDPAvailable(tabId: number): Promise<boolean> {
    return new Promise((resolve) => {
        chrome.debugger.attach({ tabId }, '1.3', () => {
            if (chrome.runtime.lastError) {
                resolve(false);
            } else {
                chrome.debugger.detach({ tabId }, () => {
                    resolve(true);
                });
            }
        });
    });
}
