/**
 * ONNX Detector - Smart pattern detection using ONNX Runtime Web
 * Note: This is a simplified implementation with fallback to heuristic detection
 * In production, you would load actual ONNX models for table/grid detection
 */

import * as ort from 'onnxruntime-web';
import { detectRepeatingPatterns, detectTableStructure, detectGridLayout } from '../../utils/pattern-detection';

export interface DetectionResult {
    type: 'table' | 'grid' | 'list' | 'repeating';
    element: Element;
    confidence: number;
    boundingBox?: {
        x: number;
        y: number;
        width: number;
        height: number;
    };
}

export class ONNXDetector {
    private session: ort.InferenceSession | null = null;
    private modelLoaded: boolean = false;

    async initialize(): Promise<void> {
        try {
            // Set WASM paths
            ort.env.wasm.wasmPaths = chrome.runtime.getURL('models/');

            // Try to load model (if available)
            // For now, we'll use heuristic fallback
            // const modelPath = chrome.runtime.getURL('models/table-detector.onnx');
            // this.session = await ort.InferenceSession.create(modelPath);
            // this.modelLoaded = true;

            console.log('ONNX detector initialized (using heuristic fallback)');
        } catch (error) {
            console.warn('ONNX model loading failed, using heuristic detection:', error);
            this.modelLoaded = false;
        }
    }

    async detectPatterns(container: Element | Document = document): Promise<DetectionResult[]> {
        const results: DetectionResult[] = [];

        if (this.modelLoaded && this.session) {
            // Use ONNX model for detection
            // This would require preprocessing the DOM/screenshot
            // and running inference
            // For now, fallback to heuristic
        }

        // Heuristic-based detection (fallback)
        results.push(...this.heuristicDetection(container));

        return results;
    }

    private heuristicDetection(container: Element | Document): DetectionResult[] {
        const results: DetectionResult[] = [];

        // Detect tables
        const tables = container.querySelectorAll('table, [role="table"]');
        tables.forEach(table => {
            if (detectTableStructure(table)) {
                const rect = table.getBoundingClientRect();
                results.push({
                    type: 'table',
                    element: table,
                    confidence: 0.9,
                    boundingBox: {
                        x: rect.x,
                        y: rect.y,
                        width: rect.width,
                        height: rect.height,
                    },
                });
            }
        });

        // Detect repeating patterns
        const patterns = detectRepeatingPatterns(container);
        patterns.forEach(pattern => {
            if (pattern.elements.length === 0) return;

            const firstElement = pattern.elements[0];
            const parent = firstElement.parentElement;
            if (!parent) return;

            const rect = parent.getBoundingClientRect();

            // Determine if it's a grid or list
            const isGrid = detectGridLayout(parent);

            results.push({
                type: isGrid ? 'grid' : 'repeating',
                element: parent,
                confidence: pattern.confidence,
                boundingBox: {
                    x: rect.x,
                    y: rect.y,
                    width: rect.width,
                    height: rect.height,
                },
            });
        });

        return results;
    }

    async detectTables(container: Element | Document = document): Promise<Element[]> {
        const results = await this.detectPatterns(container);
        return results
            .filter(r => r.type === 'table' && r.confidence > 0.7)
            .map(r => r.element);
    }

    async detectGrids(container: Element | Document = document): Promise<Element[]> {
        const results = await this.detectPatterns(container);
        return results
            .filter(r => r.type === 'grid' && r.confidence > 0.6)
            .map(r => r.element);
    }

    async detectRepeatingElements(container: Element | Document = document): Promise<Element[]> {
        const results = await this.detectPatterns(container);
        return results
            .filter(r => r.type === 'repeating' && r.confidence > 0.6)
            .map(r => r.element);
    }

    dispose(): void {
        // Clean up resources
        this.session = null;
        this.modelLoaded = false;
    }
}

// Singleton instance
let detectorInstance: ONNXDetector | null = null;

export async function getONNXDetector(): Promise<ONNXDetector> {
    if (!detectorInstance) {
        detectorInstance = new ONNXDetector();
        await detectorInstance.initialize();
    }
    return detectorInstance;
}
