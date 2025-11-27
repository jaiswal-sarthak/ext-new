import React, { useState } from 'react';
import ReactDOM from 'react-dom/client';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../components/ui/tabs';
import { Button } from '../components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/card';
import { Switch } from '../components/ui/switch';
import { Label } from '../components/ui/label';
import { Progress } from '../components/ui/progress';
import { useScraperStore } from '../lib/store/scraper-store';
import { GeminiClient, getGeminiApiKey } from '../lib/ai/gemini-client';
import { exportToJSON, copyJSONToClipboard } from '../lib/export/json-export';
import { exportToCSV, copyCSVToClipboard } from '../lib/export/csv-export';
import { exportToExcel } from '../lib/export/excel-export';
import { exportToMarkdown, copyMarkdownToClipboard } from '../lib/export/markdown-export';
import { sendEmail, getEmailConfig } from '../lib/send/resend-client';
import { sendToTelegram, getTelegramConfig } from '../lib/send/telegram-client';
import { Download, Copy, Mail, Send, Settings, Loader2, CheckCircle, XCircle } from 'lucide-react';
import '../styles/globals.css';

function Popup() {
    const {
        status,
        progress,
        data,
        error,
        config,
        setStatus,
        setProgress,
        setData,
        setError,
        updateConfig,
        reset,
    } = useScraperStore();

    const [activeTab, setActiveTab] = useState('scrape');
    const [emailInput, setEmailInput] = useState('');
    const [sendingEmail, setSendingEmail] = useState(false);
    const [sendingTelegram, setSendingTelegram] = useState(false);

    const handleStartScraping = async () => {
        try {
            reset();
            setStatus('scraping');
            setProgress(10);

            // Get current tab
            const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
            if (!tab.id) throw new Error('No active tab');

            // Start scraping based on config
            let scrapedData;

            if (config.useDeepScrape) {
                // Use CDP scraper
                setProgress(30);
                const response = await chrome.runtime.sendMessage({
                    type: 'START_CDP_SCRAPING',
                    tabId: tab.id,
                });

                if (!response.success) throw new Error(response.error);
                scrapedData = response.data;
            } else {
                // Use content script (DOM scraper)
                setProgress(30);
                const response = await chrome.tabs.sendMessage(tab.id, {
                    type: 'START_SCRAPING',
                    config,
                });

                if (!response.success) throw new Error(response.error);
                scrapedData = response.data;
            }

            setProgress(70);

            // AI post-processing if enabled
            if (config.useAI) {
                setStatus('processing');
                const apiKey = await getGeminiApiKey();
                if (apiKey) {
                    const gemini = new GeminiClient(apiKey);
                    scrapedData = await gemini.enhanceData(scrapedData, 'Clean and normalize the scraped data');
                }
            }

            setProgress(100);
            setData(scrapedData);
            setActiveTab('preview');
        } catch (err) {
            setError(err instanceof Error ? err.message : 'Scraping failed');
        }
    };

    const handleSendEmail = async () => {
        if (!emailInput || !data) return;

        try {
            setSendingEmail(true);
            const emailConfig = await getEmailConfig();
            if (!emailConfig) {
                throw new Error('Email not configured. Please configure in Options.');
            }

            // Create a config with the recipient email
            const configWithRecipient = {
                ...emailConfig,
                toEmail: emailInput
            };

            const result = await sendEmail(configWithRecipient, data);
            if (!result.success) {
                throw new Error(result.error);
            }

            alert('Email sent successfully!');
            setEmailInput('');
        } catch (err) {
            alert(err instanceof Error ? err.message : 'Failed to send email');
        } finally {
            setSendingEmail(false);
        }
    };

    const handleSendTelegram = async () => {
        if (!data) return;

        try {
            setSendingTelegram(true);
            const telegramConfig = await getTelegramConfig();
            if (!telegramConfig) {
                throw new Error('Telegram not configured. Please configure in Options.');
            }

            const result = await sendToTelegram(telegramConfig, data, true);
            if (!result.success) {
                throw new Error(result.error);
            }

            alert('Sent to Telegram successfully!');
        } catch (err) {
            alert(err instanceof Error ? err.message : 'Failed to send to Telegram');
        } finally {
            setSendingTelegram(false);
        }
    };

    const openOptions = () => {
        chrome.runtime.openOptionsPage();
    };

    return (
        <div className="extension-popup">
            <Card className="border-0 shadow-none">
                <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                        <div>
                            <CardTitle className="text-lg">Smart Web Scraper</CardTitle>
                            <CardDescription className="text-xs">AI-powered data extraction</CardDescription>
                        </div>
                        <Button variant="ghost" size="icon" onClick={openOptions}>
                            <Settings className="h-4 w-4" />
                        </Button>
                    </div>
                </CardHeader>

                <CardContent>
                    <Tabs value={activeTab} onValueChange={setActiveTab}>
                        <TabsList className="grid w-full grid-cols-3">
                            <TabsTrigger value="scrape">Scrape</TabsTrigger>
                            <TabsTrigger value="preview">Preview</TabsTrigger>
                            <TabsTrigger value="export">Export</TabsTrigger>
                        </TabsList>

                        {/* Scrape Tab */}
                        <TabsContent value="scrape" className="space-y-4">
                            <div className="space-y-3">
                                <div className="flex items-center justify-between">
                                    <Label htmlFor="smart-mode" className="text-sm">Smart Mode (ONNX+AI)</Label>
                                    <Switch
                                        id="smart-mode"
                                        checked={config.useSmartMode}
                                        onCheckedChange={(checked) => updateConfig({ useSmartMode: checked })}
                                    />
                                </div>

                                <div className="flex items-center justify-between">
                                    <Label htmlFor="deep-scrape" className="text-sm">Deep Scrape (CDP)</Label>
                                    <Switch
                                        id="deep-scrape"
                                        checked={config.useDeepScrape}
                                        onCheckedChange={(checked) => updateConfig({ useDeepScrape: checked })}
                                    />
                                </div>

                                <div className="flex items-center justify-between">
                                    <Label htmlFor="auto-detect" className="text-sm">Auto-detect Tables</Label>
                                    <Switch
                                        id="auto-detect"
                                        checked={config.autoDetectTables}
                                        onCheckedChange={(checked) => updateConfig({ autoDetectTables: checked })}
                                    />
                                </div>

                                <div className="flex items-center justify-between">
                                    <Label htmlFor="use-ai" className="text-sm">AI Enhancement</Label>
                                    <Switch
                                        id="use-ai"
                                        checked={config.useAI}
                                        onCheckedChange={(checked) => updateConfig({ useAI: checked })}
                                    />
                                </div>
                            </div>

                            <Button
                                className="w-full"
                                onClick={handleStartScraping}
                                disabled={status === 'scraping' || status === 'processing'}
                            >
                                {status === 'scraping' || status === 'processing' ? (
                                    <>
                                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                        {status === 'scraping' ? 'Scraping...' : 'Processing...'}
                                    </>
                                ) : (
                                    'Start Scraping'
                                )}
                            </Button>

                            {(status === 'scraping' || status === 'processing') && (
                                <Progress value={progress} className="w-full" />
                            )}

                            {status === 'complete' && (
                                <div className="flex items-center gap-2 text-sm text-green-600">
                                    <CheckCircle className="h-4 w-4" />
                                    Scraping completed successfully!
                                </div>
                            )}

                            {status === 'error' && (
                                <div className="flex items-center gap-2 text-sm text-red-600">
                                    <XCircle className="h-4 w-4" />
                                    {error}
                                </div>
                            )}
                        </TabsContent>

                        {/* Preview Tab */}
                        <TabsContent value="preview" className="space-y-3">
                            {data ? (
                                <div className="space-y-3">
                                    <div className="grid grid-cols-2 gap-2 text-xs">
                                        <div className="bg-secondary p-2 rounded">
                                            <div className="font-semibold">Tables</div>
                                            <div className="text-lg">{data.tables.length}</div>
                                        </div>
                                        <div className="bg-secondary p-2 rounded">
                                            <div className="font-semibold">Grids</div>
                                            <div className="text-lg">{data.grids.length}</div>
                                        </div>
                                        <div className="bg-secondary p-2 rounded">
                                            <div className="font-semibold">Lists</div>
                                            <div className="text-lg">{data.lists.length}</div>
                                        </div>
                                        <div className="bg-secondary p-2 rounded">
                                            <div className="font-semibold">Images</div>
                                            <div className="text-lg">{data.images.length}</div>
                                        </div>
                                    </div>

                                    <div className="max-h-60 overflow-y-auto bg-secondary p-3 rounded text-xs data-preview">
                                        <pre>{JSON.stringify(data, null, 2)}</pre>
                                    </div>
                                </div>
                            ) : (
                                <div className="text-center text-sm text-muted-foreground py-8">
                                    No data yet. Start scraping to see results.
                                </div>
                            )}
                        </TabsContent>

                        {/* Export Tab */}
                        <TabsContent value="export" className="space-y-3">
                            {data ? (
                                <>
                                    <div className="space-y-2">
                                        <Label className="text-sm font-semibold">Download</Label>
                                        <div className="grid grid-cols-2 gap-2">
                                            <Button size="sm" variant="outline" onClick={() => exportToJSON(data)}>
                                                <Download className="mr-2 h-3 w-3" />
                                                JSON
                                            </Button>
                                            <Button size="sm" variant="outline" onClick={() => exportToCSV(data)}>
                                                <Download className="mr-2 h-3 w-3" />
                                                CSV
                                            </Button>
                                            <Button size="sm" variant="outline" onClick={() => exportToExcel(data)}>
                                                <Download className="mr-2 h-3 w-3" />
                                                Excel
                                            </Button>
                                            <Button size="sm" variant="outline" onClick={() => exportToMarkdown(data)}>
                                                <Download className="mr-2 h-3 w-3" />
                                                Markdown
                                            </Button>
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <Label className="text-sm font-semibold">Copy to Clipboard</Label>
                                        <div className="grid grid-cols-2 gap-2">
                                            <Button size="sm" variant="outline" onClick={() => copyJSONToClipboard(data)}>
                                                <Copy className="mr-2 h-3 w-3" />
                                                JSON
                                            </Button>
                                            <Button size="sm" variant="outline" onClick={() => copyCSVToClipboard(data)}>
                                                <Copy className="mr-2 h-3 w-3" />
                                                CSV
                                            </Button>
                                            <Button size="sm" variant="outline" onClick={() => copyMarkdownToClipboard(data)}>
                                                <Copy className="mr-2 h-3 w-3" />
                                                Markdown
                                            </Button>
                                        </div>
                                    </div>

                                    <div className="space-y-2">
                                        <Label className="text-sm font-semibold">Send</Label>
                                        <div className="flex gap-2">
                                            <input
                                                type="email"
                                                placeholder="Email address"
                                                className="flex-1 h-9 rounded-md border border-input bg-background px-3 text-sm"
                                                value={emailInput}
                                                onChange={(e) => setEmailInput(e.target.value)}
                                            />
                                            <Button size="sm" onClick={handleSendEmail} disabled={sendingEmail}>
                                                <Mail className="mr-2 h-3 w-3" />
                                                Send
                                            </Button>
                                        </div>
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            className="w-full"
                                            onClick={handleSendTelegram}
                                            disabled={sendingTelegram}
                                        >
                                            <Send className="mr-2 h-3 w-3" />
                                            Send to Telegram
                                        </Button>
                                    </div>
                                </>
                            ) : (
                                <div className="text-center text-sm text-muted-foreground py-8">
                                    No data to export. Start scraping first.
                                </div>
                            )}
                        </TabsContent>
                    </Tabs>
                </CardContent>
            </Card>
        </div>
    );
}

// Mount the app
const root = document.getElementById('root');
if (root) {
    ReactDOM.createRoot(root).render(
        <React.StrictMode>
            <Popup />
        </React.StrictMode>
    );
}
