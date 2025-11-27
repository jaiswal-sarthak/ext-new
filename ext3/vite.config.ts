import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { resolve } from 'path';
import fs from 'fs';
import { viteStaticCopy } from 'vite-plugin-static-copy';

export default defineConfig({
    plugins: [
        react(),
        viteStaticCopy({
            targets: [
                {
                    src: 'public/models/*',
                    dest: 'models'
                },
                {
                    src: 'public/icons/*',
                    dest: 'icons'
                },
                {
                    src: 'manifest.json',
                    dest: '.'
                }
            ]
        }),
        {
            name: 'move-html-files',
            closeBundle() {
                const srcPopup = resolve(__dirname, 'dist/src/popup/popup.html');
                const destPopup = resolve(__dirname, 'dist/popup/popup.html');
                if (fs.existsSync(srcPopup)) {
                    fs.renameSync(srcPopup, destPopup);
                }

                const srcOptions = resolve(__dirname, 'dist/src/options/options.html');
                const destOptions = resolve(__dirname, 'dist/options/options.html');
                if (fs.existsSync(srcOptions)) {
                    fs.renameSync(srcOptions, destOptions);
                }

                const distSrc = resolve(__dirname, 'dist/src');
                if (fs.existsSync(distSrc)) {
                    fs.rmSync(distSrc, { recursive: true, force: true });
                }
            }
        }
    ],
    resolve: {
        alias: {
            '@': resolve(__dirname, './src'),
            '@/components': resolve(__dirname, './src/components'),
            '@/lib': resolve(__dirname, './src/lib'),
            '@/utils': resolve(__dirname, './src/utils')
        }
    },
    build: {
        outDir: 'dist',
        emptyOutDir: true,
        rollupOptions: {
            input: {
                popup: resolve(__dirname, 'src/popup/popup.html'),
                options: resolve(__dirname, 'src/options/options.html')
            },
            output: {
                entryFileNames: (chunkInfo) => {
                    if (chunkInfo.name === 'content') {
                        return 'content/content.js';
                    }
                    if (chunkInfo.name === 'background') {
                        return 'background/background.js';
                    }
                    if (chunkInfo.name === 'popup') {
                        return 'popup/popup.js';
                    }
                    if (chunkInfo.name === 'options') {
                        return 'options/options.js';
                    }
                    return '[name].js';
                },
                chunkFileNames: 'chunks/[name]-[hash].js',
                assetFileNames: (assetInfo) => {
                    // Handle HTML files
                    if (assetInfo.name?.endsWith('.html')) {
                        if (assetInfo.name.includes('popup')) {
                            return 'popup/popup.html';
                        }
                        if (assetInfo.name.includes('options')) {
                            return 'options/options.html';
                        }
                    }
                    // Handle other assets
                    return 'assets/[name]-[hash][extname]';
                },
                format: 'es'
            }
        }
    }
});
