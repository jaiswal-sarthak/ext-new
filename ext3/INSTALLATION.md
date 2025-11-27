# Smart Web Scraper - Installation Guide for Team

## Quick Installation Steps

### 1. Download the Extension
- Download `smart-scraper-extension.zip` from the shared location
- Extract the ZIP file to a folder on your computer (e.g., `C:\Extensions\smart-scraper`)

### 2. Install in Chrome

1. Open Google Chrome
2. Navigate to `chrome://extensions/`
3. Enable **"Developer mode"** (toggle in top-right corner)
4. Click **"Load unpacked"** button
5. Select the **extracted folder** (the one containing `manifest.json`)
6. The extension should now appear in your extensions list ✅

### 3. Pin the Extension (Optional)

1. Click the **puzzle icon** (🧩) in Chrome toolbar
2. Find "Smart Web Scraper"
3. Click the **pin icon** to keep it visible

### 4. Configure API Keys

Before using AI features, you need to configure your API keys:

1. Click the extension icon
2. Click the **Settings (⚙️)** icon
3. Enter your API keys:
   - **Gemini API Key** (for AI enhancement)
   - **Resend API Key** (optional, for email)
   - **Telegram Bot Token** (optional, for Telegram)

## Features

- **Smart Scraping**: Extract tables, lists, grids, and structured data
- **AI Enhancement**: Clean and normalize data using Gemini AI
- **Deep Scrape (CDP)**: Advanced scraping for dynamic content
- **Export**: JSON, CSV, Excel, Markdown formats
- **Send**: Email or Telegram integration

## Troubleshooting

### Extension doesn't appear after loading
- Make sure you selected the **folder** containing `manifest.json`, not the ZIP file
- Check that Developer mode is enabled
- Try reloading the extension (click refresh icon)

### "Manifest file is missing" error
- Ensure you extracted the ZIP file first
- The folder should contain: `manifest.json`, `popup/`, `background/`, etc.

### AI features not working
- Verify your Gemini API key is correct
- Check your API quota at [Google AI Studio](https://makersuite.google.com/app/apikey)
- The extension will fall back to local cleaning if AI fails

### Scraping returns empty data
- Make sure you're on a page with structured content (tables, lists, products)
- Try enabling "Deep Scrape (CDP)" for dynamic content
- Check browser console for errors (F12)

## Getting API Keys

### Gemini API Key (Free)
1. Visit [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Click "Create API Key"
3. Copy the key and paste it in extension settings

### Resend API Key (Optional)
1. Sign up at [resend.com](https://resend.com)
2. Get your API key from dashboard
3. Configure in extension settings

### Telegram Bot Token (Optional)
1. Message [@BotFather](https://t.me/botfather) on Telegram
2. Create a new bot
3. Copy the token and paste in settings

## Support

For issues or questions, contact the development team.

---

**Version**: 1.0.0  
**Last Updated**: November 2025
