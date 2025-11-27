import { create } from 'zustand';

export interface ScrapedData {
    tables: Array<{
        headers: string[];
        rows: string[][];
    }>;
    lists: Array<{
        type: 'ordered' | 'unordered';
        items: string[];
    }>;
    grids: Array<{
        items: Array<{
            title?: string;
            description?: string;
            image?: string;
            link?: string;
            price?: string;
            rating?: string;
            [key: string]: any;
        }>;
    }>;
    text: string[];
    images: Array<{
        src: string;
        alt?: string;
    }>;
    links: Array<{
        href: string;
        text: string;
    }>;
    media: Array<{
        type: 'video' | 'audio';
        src: string;
        poster?: string;
        duration?: number;
    }>;
    metadata: {
        title?: string;
        description?: string;
        url: string;
        timestamp: number;
        contentType?: 'product' | 'article' | 'listing' | 'table' | 'other';
        aiEnhanced?: boolean;
        aiConfidence?: number;
        error?: string;
    };
    raw?: any;
}

export interface ScraperConfig {
    useSmartMode: boolean; // ONNX + AI
    useDeepScrape: boolean; // CDP
    autoDetectTables: boolean;
    useAI: boolean; // Gemini post-processing
    geminiApiKey?: string;
}

export interface ScraperState {
    status: 'idle' | 'scraping' | 'processing' | 'complete' | 'error';
    progress: number;
    data: ScrapedData | null;
    error: string | null;
    config: ScraperConfig;

    // Actions
    setStatus: (status: ScraperState['status']) => void;
    setProgress: (progress: number) => void;
    setData: (data: ScrapedData) => void;
    setError: (error: string) => void;
    updateConfig: (config: Partial<ScraperConfig>) => void;
    reset: () => void;
}

const defaultConfig: ScraperConfig = {
    useSmartMode: true,
    useDeepScrape: false,
    autoDetectTables: true,
    useAI: true,
};

export const useScraperStore = create<ScraperState>((set) => ({
    status: 'idle',
    progress: 0,
    data: null,
    error: null,
    config: defaultConfig,

    setStatus: (status) => set({ status }),
    setProgress: (progress) => set({ progress }),
    setData: (data) => set({ data, status: 'complete', progress: 100 }),
    setError: (error) => set({ error, status: 'error' }),
    updateConfig: (newConfig) => set((state) => ({
        config: { ...state.config, ...newConfig }
    })),
    reset: () => set({
        status: 'idle',
        progress: 0,
        data: null,
        error: null
    }),
}));
