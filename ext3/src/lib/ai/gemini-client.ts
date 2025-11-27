/**
 * Gemini AI Client - Post-processing and data enhancement
 * Uses Google's Gemini Flash 1.5 API via direct REST calls for maximum compatibility
 */

import { ScrapedData } from '../store/scraper-store';

export type GeminiModel = 'gemini-2.5-flash' | 'gemini-2.5-flash-lite' | 'gemini-1.5-flash' | 'gemini-1.5-pro';

export interface GeminiConfig {
    apiKey: string;
    model?: GeminiModel;
    maxRetries?: number;
}

export class GeminiClient {
    private apiKey: string = '';
    private model: GeminiModel = 'gemini-2.5-flash';
    private maxRetries: number = 3;
    private baseUrl = 'https://generativelanguage.googleapis.com/v1beta/models';

    constructor(apiKey?: string, model?: GeminiModel) {
        if (apiKey) {
            this.initialize(apiKey, model);
        }
    }

    initialize(apiKey: string, model: GeminiModel = 'gemini-2.5-flash'): void {
        this.apiKey = apiKey;
        this.model = model;
    }

    async enhanceData(data: ScrapedData, prompt: string): Promise<ScrapedData> {
        // 1. Try AI Enhancement with Timeout
        try {
            if (!this.apiKey) {
                throw new Error('Gemini API key not initialized');
            }

            const fullPrompt = this.buildEnhancementPrompt(data, prompt);

            // Create a timeout promise
            const timeoutPromise = new Promise<never>((_, reject) => {
                setTimeout(() => reject(new Error('AI_TIMEOUT')), 10000); // 10 second timeout
            });

            // Race between AI and timeout
            const responseText = await Promise.race([
                this.generateContent(fullPrompt),
                timeoutPromise
            ]);

            const enhancedData = this.parseResponse(responseText);

            // Merge enhanced data with original metadata and preserved fields
            return {
                ...enhancedData,
                images: data.images, // Preserve original images
                media: data.media,   // Preserve original media
                metadata: {
                    ...data.metadata,
                    ...enhancedData.metadata,
                    aiEnhanced: true,
                    aiConfidence: 0.95
                }
            };

        } catch (error: any) {
            console.warn('AI Enhancement failed or timed out, switching to local fallback:', error);

            const isQuotaExceeded = error.message === 'QUOTA_EXCEEDED' ||
                (error.message && error.message.includes('429'));

            // 2. Fallback to Local Enhancement
            const localResult = this.localEnhanceData(data);

            if (isQuotaExceeded) {
                localResult.metadata.error = 'AI Quota Exceeded - Switched to Local Mode';
            }

            return localResult;
        }
    }

    private localEnhanceData(data: ScrapedData): ScrapedData {
        console.log('Running local enhancement fallback...');

        // Deep copy to avoid mutating original
        const enhanced = JSON.parse(JSON.stringify(data)) as ScrapedData;

        // 1. Clean Text
        if (enhanced.text) {
            enhanced.text = enhanced.text
                .map(t => t.trim())
                .filter(t => t.length > 0)
                .filter((t, i, arr) => arr.indexOf(t) === i); // Deduplicate
        }

        // 2. Clean Lists
        if (enhanced.lists) {
            enhanced.lists.forEach(list => {
                list.items = list.items
                    .map(i => i.trim())
                    .filter(i => i.length > 0);
            });
        }

        // 3. Clean Tables (Basic normalization)
        if (enhanced.tables) {
            enhanced.tables.forEach(table => {
                // Remove empty rows
                table.rows = table.rows.filter(row => row.some(cell => cell.trim().length > 0));
            });
        }

        // 4. Clean Grids (Price normalization example)
        if (enhanced.grids) {
            enhanced.grids.forEach(grid => {
                grid.items.forEach(item => {
                    // Normalize Price if present
                    if (item.price && typeof item.price === 'string') {
                        // Extract numbers from string like "$1,299.99" -> 1299.99
                        const match = item.price.match(/[\d,.]+/);
                        if (match) {
                            item.price_raw = parseFloat(match[0].replace(/,/g, ''));
                        }
                    }
                });
            });
        }

        // Update Metadata
        enhanced.metadata = {
            ...enhanced.metadata,
            aiEnhanced: true, // It is "enhanced", just locally
            aiConfidence: 0.5, // Lower confidence for local fallback
            description: (enhanced.metadata.description || '') + ' (Locally Enhanced)'
        };

        return enhanced;
    }

    private async generateContent(prompt: string): Promise<string> {
        const url = `${this.baseUrl}/${this.model}:generateContent?key=${this.apiKey}`;

        const payload = {
            contents: [{
                parts: [{ text: prompt }]
            }],
            generationConfig: {
                temperature: 0.1,
                topK: 1,
                topP: 1,
            }
        };

        let lastError: Error | null = null;

        for (let attempt = 1; attempt <= this.maxRetries; attempt++) {
            try {
                const response = await fetch(url, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(payload)
                });

                if (!response.ok) {
                    const errorData = await response.json().catch(() => ({}));

                    // Check for Quota Exceeded
                    if (response.status === 429) {
                        throw new Error('QUOTA_EXCEEDED');
                    }

                    throw new Error(`API Error ${response.status}: ${JSON.stringify(errorData)}`);
                }

                const data = await response.json();

                if (data.candidates && data.candidates.length > 0 && data.candidates[0].content) {
                    return data.candidates[0].content.parts[0].text;
                } else {
                    throw new Error('No content generated');
                }

            } catch (error) {
                lastError = error as Error;
                console.warn(`Attempt ${attempt} failed:`, error);
                if (attempt < this.maxRetries) {
                    await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
                }
            }
        }

        throw lastError || new Error('Failed to generate content after retries');
    }

    private buildEnhancementPrompt(data: ScrapedData, userPrompt: string): string {
        // Optimize data payload to reduce token count and latency
        const optimizedData = this.prepareDataForAI(data);

        return `
        You are an AI data cleaner and enhancer.
        
        User Instruction: "${userPrompt}"
        
        Input Data (JSON):
        ${JSON.stringify(optimizedData, null, 2)}
        
        Task:
        1. Clean the data (remove ads, navigation items, duplicates).
        2. Normalize fields (prices to numbers, dates to ISO).
        3. Extract missing fields if possible from context.
        4. Return ONLY valid JSON matching the ScrapedData structure.
        5. Do not include markdown formatting (like \`\`\`json).
        
        Output JSON:
        `;
    }

    private prepareDataForAI(data: ScrapedData): Partial<ScrapedData> {
        // Create a lightweight copy of the data for AI processing
        const cleanData: Partial<ScrapedData> = {
            metadata: data.metadata,
            tables: data.tables.slice(0, 10), // Limit to top 10 tables
            lists: data.lists.slice(0, 10),   // Limit to top 10 lists
            grids: data.grids.slice(0, 5),    // Limit to top 5 grids
            text: data.text.slice(0, 50).map(t => t.length > 200 ? t.substring(0, 200) + '...' : t), // Limit text items and length
            links: data.links.slice(0, 50),   // Limit links
            // Exclude images and media to save tokens
        };

        // If grids have many items, limit them
        if (cleanData.grids) {
            cleanData.grids = cleanData.grids.map(grid => ({
                ...grid,
                items: grid.items.slice(0, 20) // Limit grid items
            }));
        }

        // If lists have many items, limit them
        if (cleanData.lists) {
            cleanData.lists = cleanData.lists.map(list => ({
                ...list,
                items: list.items.slice(0, 20) // Limit list items
            }));
        }

        return cleanData;
    }

    private parseResponse(text: string): ScrapedData {
        try {
            // Remove markdown code blocks if present
            const cleanText = text.replace(/```json/g, '').replace(/```/g, '').trim();
            return JSON.parse(cleanText);
        } catch (error) {
            console.error('Failed to parse Gemini response:', error);
            throw new Error('Invalid JSON response from Gemini');
        }
    }
}

// Chrome Storage utility functions
const GEMINI_API_KEY_STORAGE_KEY = 'gemini_api_key';

export async function saveGeminiApiKey(apiKey: string): Promise<void> {
    return new Promise((resolve) => {
        chrome.storage.local.set({ [GEMINI_API_KEY_STORAGE_KEY]: apiKey }, () => {
            resolve();
        });
    });
}

export async function getGeminiApiKey(): Promise<string | null> {
    return new Promise((resolve) => {
        chrome.storage.local.get([GEMINI_API_KEY_STORAGE_KEY], (result) => {
            resolve(result[GEMINI_API_KEY_STORAGE_KEY] || null);
        });
    });
}
