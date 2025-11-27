/**
 * Resend Email Client
 */

import { ScrapedData } from '../store/scraper-store';

export interface EmailConfig {
    apiKey: string;
    toEmail: string; // User's own email (verified in Resend)
}

export async function sendEmail(
    config: EmailConfig,
    data: ScrapedData
): Promise<{ success: boolean; error?: string }> {
    try {
        // Resend allows sending to your own verified email without a custom domain
        const response = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${config.apiKey}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                from: 'onboarding@resend.dev', // Resend's default sender for testing
                to: config.toEmail,
                subject: `Scraped Data: ${data.metadata.title || 'Web Scraping Results'}`,
                html: generateEmailHTML(data),
                attachments: [
                    {
                        filename: 'scraped-data.json',
                        content: btoa(JSON.stringify(data, null, 2)),
                    },
                ],
            }),
        });

        if (!response.ok) {
            const errorData = await response.json();
            return {
                success: false,
                error: errorData.message || `HTTP ${response.status}: ${response.statusText}`
            };
        }

        return { success: true };
    } catch (error) {
        return {
            success: false,
            error: error instanceof Error ? error.message : 'Unknown error'
        };
    }
}

export async function testEmailConnection(config: EmailConfig): Promise<{ success: boolean; error?: string }> {
    try {
        const response = await fetch('https://api.resend.com/emails', {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${config.apiKey}`,
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                from: 'onboarding@resend.dev',
                to: config.toEmail,
                subject: 'Smart Web Scraper - Test Connection',
                html: '<h1>Test Successful!</h1><p>Your email configuration is working correctly.</p>',
            }),
        });

        if (!response.ok) {
            const errorData = await response.json();
            return {
                success: false,
                error: errorData.message || `HTTP ${response.status}: ${response.statusText}`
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

function generateEmailHTML(data: ScrapedData): string {
    return `
<!DOCTYPE html>
<html>
<head>
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background: #3b82f6; color: white; padding: 20px; border-radius: 8px; }
    .content { padding: 20px 0; }
    .metadata { background: #f3f4f6; padding: 15px; border-radius: 8px; margin: 20px 0; }
    .stats { display: flex; gap: 20px; margin: 20px 0; }
    .stat { flex: 1; text-align: center; padding: 15px; background: #eff6ff; border-radius: 8px; }
    .stat-number { font-size: 24px; font-weight: bold; color: #3b82f6; }
    .stat-label { font-size: 12px; color: #6b7280; }
    table { width: 100%; border-collapse: collapse; margin: 10px 0; }
    th, td { padding: 8px; text-align: left; border-bottom: 1px solid #e5e7eb; }
    th { background: #f9fafb; font-weight: 600; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Web Scraping Results</h1>
      <p>${data.metadata.title || 'Scraped Data'}</p>
    </div>
    
    <div class="content">
      <div class="metadata">
        <p><strong>URL:</strong> <a href="${data.metadata.url}">${data.metadata.url}</a></p>
        <p><strong>Date:</strong> ${new Date(data.metadata.timestamp).toLocaleString()}</p>
      </div>
      
      <div class="stats">
        <div class="stat">
          <div class="stat-number">${data.tables.length}</div>
          <div class="stat-label">Tables</div>
        </div>
        <div class="stat">
          <div class="stat-number">${data.grids.length}</div>
          <div class="stat-label">Grids</div>
        </div>
        <div class="stat">
          <div class="stat-number">${data.lists.length}</div>
          <div class="stat-label">Lists</div>
        </div>
        <div class="stat">
          <div class="stat-number">${data.images.length}</div>
          <div class="stat-label">Images</div>
        </div>
      </div>
      
      <p>The complete scraped data is attached as a JSON file.</p>
      
      ${data.tables.length > 0 ? `
        <h2>Sample Table Data</h2>
        ${tableToHTML(data.tables[0])}
      ` : ''}
    </div>
  </div>
</body>
</html>
  `;
}

function tableToHTML(table: { headers: string[]; rows: string[][] }): string {
    let html = '<table>';

    if (table.headers.length > 0) {
        html += '<thead><tr>';
        table.headers.forEach(header => {
            html += `<th>${header}</th>`;
        });
        html += '</tr></thead>';
    }

    html += '<tbody>';
    table.rows.slice(0, 10).forEach(row => {
        html += '<tr>';
        row.forEach(cell => {
            html += `<td>${cell}</td>`;
        });
        html += '</tr>';
    });
    html += '</tbody></table>';

    if (table.rows.length > 10) {
        html += `<p><em>... and ${table.rows.length - 10} more rows</em></p>`;
    }

    return html;
}

// Storage helpers
export async function getEmailConfig(): Promise<EmailConfig | null> {
    return new Promise((resolve) => {
        chrome.storage.local.get(['resendApiKey', 'resendToEmail'], (result) => {
            if (result.resendApiKey && result.resendToEmail) {
                resolve({
                    apiKey: result.resendApiKey,
                    toEmail: result.resendToEmail,
                });
            } else {
                resolve(null);
            }
        });
    });
}

export async function saveEmailConfig(config: EmailConfig): Promise<void> {
    return new Promise((resolve) => {
        chrome.storage.local.set({
            resendApiKey: config.apiKey,
            resendToEmail: config.toEmail,
        }, () => {
            resolve();
        });
    });
}
