# Smart Web Scraper - Chrome Extension

A production-grade Chrome extension for intelligent web scraping with AI-powered data extraction, ONNX pattern detection, and multiple export options.

## Features

### 🎯 3-Layered Scraping System
1. **DOM Scraper** - Default extraction from visible elements
2. **CDP Scraper** - Advanced scraping using Chrome DevTools Protocol for dynamic content
3. **ONNX Detector** - Smart pattern detection for tables, grids, and repeating elements

### 🤖 AI Post-Processing
- **Gemini Flash 1.5** integration for data cleanup and normalization
- Auto-detect product fields (price, rating, specs)
- Auto-detect article fields (title, author, date)
- Add missing table headers
- Remove duplicate and noise data

### 📤 Export Options
- JSON
- CSV
- Excel (.xlsx)
- Markdown
- Copy to clipboard

### 📧 Send Features
- **Email** via Resend API
- **Telegram** via Bot API

### 🎨 Modern UI
- React 18 + TypeScript
- TailwindCSS + ShadCN UI
- 3-tab interface (Scrape, Preview, Export)
- Real-time progress tracking

## Installation

### From Source

1. Clone or download this repository
2. Install dependencies:
   ```bash
   npm install
   ```

3. Build the extension:
   ```bash
   npm run build
   ```

4. Load in Chrome:
   - Open `chrome://extensions/`
   - Enable "Developer mode"
   - Click "Load unpacked"
   - Select the `dist` folder

## Configuration

### Gemini AI (Optional but Recommended)

1. Get a free API key from [Google AI Studio](https://makersuite.google.com/app/apikey)
2. Open extension options
3. Navigate to "Gemini AI" tab
4. Enter your API key
5. Save settings

### Email via Resend (Optional)

1. Sign up at [Resend](https://resend.com)
2. Get your API key from the dashboard
3. Verify your domain
4. Open extension options
5. Navigate to "Email (Resend)" tab
6. Enter API key and from email
7. Save settings

### Telegram (Optional)

1. Open Telegram and search for @BotFather
2. Send `/newbot` and follow instructions
3. Copy the Bot Token
4. Search for @userinfobot to get your Chat ID
5. Open extension options
6. Navigate to "Telegram" tab
7. Enter Bot Token and Chat ID
8. Save settings

## Usage

1. Navigate to any webpage you want to scrape
2. Click the extension icon
3. Configure scraping options:
   - **Smart Mode** - Enable ONNX + AI detection
   - **Deep Scrape** - Use CDP for dynamic content
   - **Auto-detect Tables** - Automatically find table structures
   - **AI Enhancement** - Use Gemini for data cleanup
4. Click "Start Scraping"
5. View results in the Preview tab
6. Export or send data from the Export tab

## Supported Websites

The extension works on most websites including:
- E-commerce (Amazon, Flipkart, etc.)
- Social media (LinkedIn, Instagram, etc.)
- News portals
- Listing sites
- Blogs with infinite scroll
- JS-heavy applications

## Development

### Project Structure

```
/extension
├── /public
│   ├── /icons
│   └── /models (ONNX models)
├── /src
│   ├── /components/ui (ShadCN components)
│   ├── /content (Content script)
│   ├── /background (Service worker)
│   ├── /popup (Popup UI)
│   ├── /options (Options page)
│   ├── /lib
│   │   ├── /scrapers (DOM, CDP, ONNX)
│   │   ├── /ai (Gemini client)
│   │   ├── /export (JSON, CSV, Excel, Markdown)
│   │   ├── /send (Email, Telegram)
│   │   └── /store (Zustand state)
│   ├── /utils
│   └── /styles
├── manifest.json
├── vite.config.ts
└── package.json
```

### Build Commands

```bash
# Development build
npm run dev

# Production build
npm run build

# Type checking
npm run type-check

# Linting
npm run lint
```

## Permissions

The extension requires the following permissions:
- `activeTab` - Access current tab content
- `storage` - Store configuration
- `debugger` - CDP scraping (advanced features)
- `scripting` - Inject content scripts
- `tabs` - Tab management
- `<all_urls>` - Work on any website

## Privacy

- All scraping happens locally in your browser
- No data is sent to external servers (except when using optional AI/email/telegram features)
- API keys are stored locally in Chrome's storage
- You control all data export and sharing

## License

MIT License - See LICENSE file for details

## Support

For issues, questions, or feature requests, please open an issue on GitHub.

## Credits

Built with:
- React 18
- TypeScript
- Vite
- TailwindCSS
- ShadCN UI
- ONNX Runtime Web
- Google Generative AI
- SheetJS
- Resend
- Telegram Bot API
