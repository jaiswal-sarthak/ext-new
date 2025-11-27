import { build } from 'vite';
import { resolve } from 'path';
import { fileURLToPath } from 'url';
import { dirname } from 'path';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Build each entry point separately to avoid code splitting
async function buildAll() {
    // Build popup and options with the regular config (clears dist first)
    await build({
        configFile: 'vite.config.ts'
    });

    // Build content script
    await build({
        configFile: false,
        build: {
            outDir: 'dist',
            emptyOutDir: false,
            lib: {
                entry: resolve(__dirname, 'src/content/content.ts'),
                name: 'ContentScript',
                formats: ['iife'],
                fileName: () => 'content/content.js'
            },
            // rollupOptions removed
        }
    });

    // Build background script
    await build({
        configFile: false,
        build: {
            outDir: 'dist',
            emptyOutDir: false,
            lib: {
                entry: resolve(__dirname, 'src/background/service-worker.ts'),
                name: 'BackgroundScript',
                formats: ['iife'],
                fileName: () => 'background/background.js'
            },
            // rollupOptions removed
        }
    });

    console.log('✓ Build complete!');
}

buildAll().catch(console.error);
