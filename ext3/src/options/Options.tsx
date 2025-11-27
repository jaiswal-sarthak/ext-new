import React, { useState, useEffect } from 'react';
import ReactDOM from 'react-dom/client';
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '../components/ui/card';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { Button } from '../components/ui/button';
import { Tabs, TabsList, TabsTrigger, TabsContent } from '../components/ui/tabs';
import { saveGeminiApiKey, getGeminiApiKey } from '../lib/ai/gemini-client';
import { saveEmailConfig, getEmailConfig, testEmailConnection } from '../lib/send/resend-client';
import { saveTelegramConfig, getTelegramConfig, testTelegramConnection } from '../lib/send/telegram-client';
import { Save, CheckCircle, ExternalLink, Loader2 } from 'lucide-react';
import '../styles/globals.css';

function Options() {
    const [geminiApiKey, setGeminiApiKey] = useState('');
    const [resendApiKey, setResendApiKey] = useState('');
    const [resendToEmail, setResendToEmail] = useState('');
    const [telegramBotToken, setTelegramBotToken] = useState('');
    const [telegramChatId, setTelegramChatId] = useState('');
    const [saved, setSaved] = useState(false);
    const [testingEmail, setTestingEmail] = useState(false);
    const [testingTelegram, setTestingTelegram] = useState(false);
    const [testResult, setTestResult] = useState<{ type: 'email' | 'telegram'; success: boolean; message: string } | null>(null);

    useEffect(() => {
        loadSettings();
    }, []);

    const loadSettings = async () => {
        const geminiKey = await getGeminiApiKey();
        if (geminiKey) setGeminiApiKey(geminiKey);

        const emailConfig = await getEmailConfig();
        if (emailConfig) {
            setResendApiKey(emailConfig.apiKey);
            setResendToEmail(emailConfig.toEmail);
        }

        const telegramConfig = await getTelegramConfig();
        if (telegramConfig) {
            setTelegramBotToken(telegramConfig.botToken);
            setTelegramChatId(telegramConfig.chatId);
        }
    };

    const handleSaveGemini = async () => {
        await saveGeminiApiKey(geminiApiKey);
        showSavedMessage();
    };

    const handleSaveEmail = async () => {
        await saveEmailConfig({
            apiKey: resendApiKey,
            toEmail: resendToEmail,
        });
        showSavedMessage();
    };

    const handleTestEmail = async () => {
        setTestingEmail(true);
        setTestResult(null);
        const result = await testEmailConnection({
            apiKey: resendApiKey,
            toEmail: resendToEmail,
        });
        setTestingEmail(false);
        setTestResult({
            type: 'email',
            success: result.success,
            message: result.success ? 'Test email sent successfully! Check your inbox.' : result.error || 'Test failed'
        });
        setTimeout(() => setTestResult(null), 5000);
    };

    const handleTestTelegram = async () => {
        setTestingTelegram(true);
        setTestResult(null);
        const result = await testTelegramConnection({
            botToken: telegramBotToken,
            chatId: telegramChatId,
        });
        setTestingTelegram(false);
        setTestResult({
            type: 'telegram',
            success: result.success,
            message: result.success ? 'Test message sent successfully! Check Telegram.' : result.error || 'Test failed'
        });
        setTimeout(() => setTestResult(null), 5000);
    };

    const handleSaveTelegram = async () => {
        await saveTelegramConfig({
            botToken: telegramBotToken,
            chatId: telegramChatId,
        });
        showSavedMessage();
    };

    const showSavedMessage = () => {
        setSaved(true);
        setTimeout(() => setSaved(false), 3000);
    };

    return (
        <div className="min-h-screen bg-background p-8">
            <div className="max-w-4xl mx-auto space-y-6">
                <div>
                    <h1 className="text-3xl font-bold">Smart Web Scraper Settings</h1>
                    <p className="text-muted-foreground mt-2">
                        Configure API keys and preferences for enhanced scraping features
                    </p>
                </div>

                {saved && (
                    <div className="flex items-center gap-2 bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 p-4 rounded-lg">
                        <CheckCircle className="h-5 w-5" />
                        Settings saved successfully!
                    </div>
                )}

                <Tabs defaultValue="gemini" className="w-full">
                    <TabsList className="grid w-full grid-cols-3">
                        <TabsTrigger value="gemini">Gemini AI</TabsTrigger>
                        <TabsTrigger value="email">Email (Resend)</TabsTrigger>
                        <TabsTrigger value="telegram">Telegram</TabsTrigger>
                    </TabsList>

                    {/* Gemini AI Tab */}
                    <TabsContent value="gemini">
                        <Card>
                            <CardHeader>
                                <CardTitle>Gemini AI Configuration</CardTitle>
                                <CardDescription>
                                    Enable AI-powered data enhancement and normalization
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="space-y-2">
                                    <Label htmlFor="gemini-key">API Key</Label>
                                    <Input
                                        id="gemini-key"
                                        type="password"
                                        placeholder="Enter your Gemini API key"
                                        value={geminiApiKey}
                                        onChange={(e) => setGeminiApiKey(e.target.value)}
                                    />
                                    <p className="text-xs text-muted-foreground">
                                        Get your free API key from{' '}
                                        <a
                                            href="https://makersuite.google.com/app/apikey"
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-primary hover:underline inline-flex items-center gap-1"
                                        >
                                            Google AI Studio
                                            <ExternalLink className="h-3 w-3" />
                                        </a>
                                    </p>
                                </div>

                                <div className="bg-secondary p-4 rounded-lg space-y-2">
                                    <h4 className="font-semibold text-sm">What does Gemini AI do?</h4>
                                    <ul className="text-sm text-muted-foreground space-y-1 list-disc list-inside">
                                        <li>Cleans and normalizes scraped data</li>
                                        <li>Auto-detects product fields (price, rating, specs)</li>
                                        <li>Auto-detects article fields (title, author, date)</li>
                                        <li>Adds missing table headers</li>
                                        <li>Removes duplicate and noise data</li>
                                    </ul>
                                </div>

                                <Button onClick={handleSaveGemini} className="w-full">
                                    <Save className="mr-2 h-4 w-4" />
                                    Save Gemini Settings
                                </Button>
                            </CardContent>
                        </Card>
                    </TabsContent>

                    {/* Email Tab */}
                    <TabsContent value="email">
                        <Card>
                            <CardHeader>
                                <CardTitle>Email Configuration (Resend)</CardTitle>
                                <CardDescription>
                                    Send scraped data via email using Resend API
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="space-y-2">
                                    <Label htmlFor="resend-key">Resend API Key</Label>
                                    <Input
                                        id="resend-key"
                                        type="password"
                                        placeholder="re_..."
                                        value={resendApiKey}
                                        onChange={(e) => setResendApiKey(e.target.value)}
                                    />
                                    <p className="text-xs text-muted-foreground">
                                        Get your API key from{' '}
                                        <a
                                            href="https://resend.com/api-keys"
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-primary hover:underline inline-flex items-center gap-1"
                                        >
                                            Resend Dashboard
                                            <ExternalLink className="h-3 w-3" />
                                        </a>
                                    </p>
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="to-email">Your Email</Label>
                                    <Input
                                        id="to-email"
                                        type="email"
                                        placeholder="jsarthak135@gmail.com"
                                        value={resendToEmail}
                                        onChange={(e) => setResendToEmail(e.target.value)}
                                    />
                                    <p className="text-xs text-muted-foreground">
                                        Scraped data will be sent to this email (must be verified in Resend)
                                    </p>
                                </div>

                                {testResult && testResult.type === 'email' && (
                                    <div className={`flex items-center gap-2 p-4 rounded-lg ${testResult.success
                                            ? 'bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400'
                                            : 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400'
                                        }`}>
                                        <CheckCircle className="h-5 w-5" />
                                        {testResult.message}
                                    </div>
                                )}

                                <div className="flex gap-2">
                                    <Button onClick={handleSaveEmail} className="flex-1">
                                        <Save className="mr-2 h-4 w-4" />
                                        Save Settings
                                    </Button>
                                    <Button
                                        onClick={handleTestEmail}
                                        variant="outline"
                                        disabled={testingEmail || !resendApiKey || !resendToEmail}
                                        className="flex-1"
                                    >
                                        {testingEmail ? (
                                            <>
                                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                                Testing...
                                            </>
                                        ) : (
                                            'Test Connection'
                                        )}
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    </TabsContent>

                    {/* Telegram Tab */}
                    <TabsContent value="telegram">
                        <Card>
                            <CardHeader>
                                <CardTitle>Telegram Configuration</CardTitle>
                                <CardDescription>
                                    Send scraped data to Telegram using Bot API
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div className="space-y-2">
                                    <Label htmlFor="bot-token">Bot Token</Label>
                                    <Input
                                        id="bot-token"
                                        type="password"
                                        placeholder="123456789:ABCdefGHIjklMNOpqrsTUVwxyz"
                                        value={telegramBotToken}
                                        onChange={(e) => setTelegramBotToken(e.target.value)}
                                    />
                                    <p className="text-xs text-muted-foreground">
                                        Create a bot with{' '}
                                        <a
                                            href="https://t.me/botfather"
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-primary hover:underline inline-flex items-center gap-1"
                                        >
                                            @BotFather
                                            <ExternalLink className="h-3 w-3" />
                                        </a>
                                    </p>
                                </div>

                                <div className="space-y-2">
                                    <Label htmlFor="chat-id">Chat ID</Label>
                                    <Input
                                        id="chat-id"
                                        type="text"
                                        placeholder="123456789"
                                        value={telegramChatId}
                                        onChange={(e) => setTelegramChatId(e.target.value)}
                                    />
                                    <p className="text-xs text-muted-foreground">
                                        Get your Chat ID from{' '}
                                        <a
                                            href="https://t.me/userinfobot"
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            className="text-primary hover:underline inline-flex items-center gap-1"
                                        >
                                            @userinfobot
                                            <ExternalLink className="h-3 w-3" />
                                        </a>
                                    </p>
                                </div>

                                <div className="bg-secondary p-4 rounded-lg space-y-2">
                                    <h4 className="font-semibold text-sm">Setup Instructions</h4>
                                    <ol className="text-sm text-muted-foreground space-y-1 list-decimal list-inside">
                                        <li>Open Telegram and search for @BotFather</li>
                                        <li>Send /newbot and follow the instructions</li>
                                        <li>Copy the Bot Token provided</li>
                                        <li>Search for @userinfobot to get your Chat ID</li>
                                        <li>Start a conversation with your new bot</li>
                                    </ol>
                                </div>

                                {testResult && testResult.type === 'telegram' && (
                                    <div className={`flex items-center gap-2 p-4 rounded-lg ${testResult.success
                                            ? 'bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400'
                                            : 'bg-red-50 dark:bg-red-900/20 text-red-600 dark:text-red-400'
                                        }`}>
                                        <CheckCircle className="h-5 w-5" />
                                        {testResult.message}
                                    </div>
                                )}

                                <div className="flex gap-2">
                                    <Button onClick={handleSaveTelegram} className="flex-1">
                                        <Save className="mr-2 h-4 w-4" />
                                        Save Settings
                                    </Button>
                                    <Button
                                        onClick={handleTestTelegram}
                                        variant="outline"
                                        disabled={testingTelegram || !telegramBotToken || !telegramChatId}
                                        className="flex-1"
                                    >
                                        {testingTelegram ? (
                                            <>
                                                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                                Testing...
                                            </>
                                        ) : (
                                            'Test Connection'
                                        )}
                                    </Button>
                                </div>
                            </CardContent>
                        </Card>
                    </TabsContent>
                </Tabs>

                <Card>
                    <CardHeader>
                        <CardTitle>About</CardTitle>
                    </CardHeader>
                    <CardContent className="space-y-2 text-sm text-muted-foreground">
                        <p>
                            <strong>Smart Web Scraper</strong> v1.0.0
                        </p>
                        <p>
                            A production-grade Chrome extension for intelligent web scraping with AI-powered
                            data extraction, ONNX pattern detection, and multiple export options.
                        </p>
                        <p className="pt-2">
                            Features: DOM Scraping • CDP Deep Scraping • ONNX Detection • Gemini AI Enhancement
                            • JSON/CSV/Excel/Markdown Export • Email & Telegram Integration
                        </p>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}

// Mount the app
const root = document.getElementById('root');
if (root) {
    ReactDOM.createRoot(root).render(
        <React.StrictMode>
            <Options />
        </React.StrictMode>
    );
}
