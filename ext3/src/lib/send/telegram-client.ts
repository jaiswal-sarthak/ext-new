/**
 * Telegram Bot Client
 */

import { ScrapedData } from '../store/scraper-store';

export interface TelegramConfig {
    botToken: string;
    chatId: string;
}

export async function sendToTelegram(
    config: TelegramConfig,
    data: ScrapedData,
    asFile: boolean = false
): Promise<{ success: boolean; error?: string }> {
    try {
        if (asFile) {
            return await sendAsDocument(config, data);
        } else {
            return await sendAsMessage(config, data);
        }
    } catch (error) {
        return {
            success: false,
            error: error instanceof Error ? error.message : 'Unknown error',
        };
    }
}

async function sendAsMessage(
    config: TelegramConfig,
    data: ScrapedData
): Promise<{ success: boolean; error?: string }> {
    const message = formatTelegramMessage(data);

    const response = await fetch(
        `https://api.telegram.org/bot${config.botToken}/sendMessage`,
        {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                chat_id: config.chatId,
                text: message,
                parse_mode: 'Markdown',
            }),
        }
    );

    if (!response.ok) {
        const error = await response.text();
        return { success: false, error };
    }

    return { success: true };
}

async function sendAsDocument(
    config: TelegramConfig,
    data: ScrapedData
): Promise<{ success: boolean; error?: string }> {
    // Create JSON file
    const jsonString = JSON.stringify(data, null, 2);
    const blob = new Blob([jsonString], { type: 'application/json' });

    // Create form data
    const formData = new FormData();
    formData.append('chat_id', config.chatId);
    formData.append('document', blob, 'scraped-data.json');
    formData.append('caption', `Scraped data from: ${data.metadata.url}`);

    const response = await fetch(
        `https://api.telegram.org/bot${config.botToken}/sendDocument`,
        {
            method: 'POST',
            body: formData,
        }
    );

    if (!response.ok) {
        const error = await response.text();
        return { success: false, error };
    }

    return { success: true };
}

function formatTelegramMessage(data: ScrapedData): string {
    const lines: string[] = [];

    lines.push(`*${data.metadata.title || 'Scraped Data'}*\n`);
    lines.push(`🔗 ${data.metadata.url}\n`);
    lines.push(`📅 ${new Date(data.metadata.timestamp).toLocaleString()}\n`);
    lines.push('');

    lines.push('📊 *Summary:*');
    lines.push(`• Tables: ${data.tables.length}`);
    lines.push(`• Grids: ${data.grids.length}`);
    lines.push(`• Lists: ${data.lists.length}`);
    lines.push(`• Images: ${data.images.length}`);
    lines.push(`• Links: ${data.links.length}`);
    lines.push('');

    // Add sample data
    if (data.tables.length > 0) {
        lines.push('📋 *Sample Table:*');
        const table = data.tables[0];
        if (table.headers.length > 0) {
            lines.push(`Headers: ${table.headers.join(', ')}`);
        }
        lines.push(`Rows: ${table.rows.length}`);
        lines.push('');
    }

    if (data.grids.length > 0 && data.grids[0].items.length > 0) {
        lines.push('🎯 *Sample Grid Item:*');
        const item = data.grids[0].items[0];
        Object.entries(item).slice(0, 5).forEach(([key, value]) => {
            lines.push(`• ${key}: ${String(value).substring(0, 50)}`);
        });
        lines.push('');
    }

    lines.push('_Full data available in JSON format_');

    return lines.join('\n');
}

export async function testTelegramConnection(config: TelegramConfig): Promise<{ success: boolean; error?: string }> {
    try {
        const response = await fetch(
            `https://api.telegram.org/bot${config.botToken}/sendMessage`,
            {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    chat_id: config.chatId,
                    text: '✅ *Test Successful!*\n\nYour Telegram configuration is working correctly.',
                    parse_mode: 'Markdown',
                }),
            }
        );

        if (!response.ok) {
            const errorData = await response.json();
            return {
                success: false,
                error: errorData.description || `HTTP ${response.status}: ${response.statusText}`
            };
        }

        return { success: true };
    } catch (error) {
        return {
            success: false,
            error: error instanceof Error ? error.message : 'Connection failed'
        };
    }
}

// Storage helpers
export async function getTelegramConfig(): Promise<TelegramConfig | null> {
    return new Promise((resolve) => {
        chrome.storage.local.get(['telegramBotToken', 'telegramChatId'], (result) => {
            if (result.telegramBotToken && result.telegramChatId) {
                resolve({
                    botToken: result.telegramBotToken,
                    chatId: result.telegramChatId,
                });
            } else {
                resolve(null);
            }
        });
    });
}

export async function saveTelegramConfig(config: TelegramConfig): Promise<void> {
    return new Promise((resolve) => {
        chrome.storage.local.set({
            telegramBotToken: config.botToken,
            telegramChatId: config.chatId,
        }, () => {
            resolve();
        });
    });
}
