export * from './client.js';
export * from './types/index.js';
export * from './files/index.js';
export * from './agents/research.js';
export * from './agents/computer.js';
export * from './live/index.js';
export * from './utils/benchmark.js';
export * from './caching/index.js';
export * from './embeddings/index.js';
export * from './tuning/index.js';

// Default export for easy usage
import { Gemini } from './client.js';
export default Gemini;
