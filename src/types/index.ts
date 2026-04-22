import {
  GenerateContentResponse,
  SafetySetting as GenAISafetySetting,
  Content,
  CachedContent as GenAICachedContent,
  Tool,
  McpServer,
  HarmCategory,
  HarmBlockThreshold,
} from '@google/genai';

/**
 * Supported Gemini models (Latest 2026 Edition).
 */
export type GeminiModel =
  | 'gemini-2.5-pro'
  | 'gemini-2.5-flash'
  | 'gemini-2.5-flash-lite'
  | 'gemini-3.1-pro-preview'
  | 'gemini-3.0-flash-preview'
  | 'gemini-3.1-flash-lite-preview'
  | 'gemini-3.1-flash-live-preview'
  | 'gemini-3.1-flash-tts-preview'
  | 'text-embedding-004'
  | 'aqa'
  | (string & {});

/**
 * Safety presets for easier configuration.
 */
export const SafetyPresets = {
  STRICT: Object.values(HarmCategory).map((category) => ({
    category,
    threshold: HarmBlockThreshold.BLOCK_LOW_AND_ABOVE,
  })),
  BALANCED: Object.values(HarmCategory).map((category) => ({
    category,
    threshold: HarmBlockThreshold.BLOCK_MEDIUM_AND_ABOVE,
  })),
  NONE: Object.values(HarmCategory).map((category) => ({
    category,
    threshold: HarmBlockThreshold.BLOCK_NONE,
  })),
};

/**
 * Safety setting configuration.
 */
export type SafetySetting = GenAISafetySetting;

/**
 * Configuration for the Gemini client.
 */
export interface GeminiConfig {
  /** Google AI API Key */
  apiKey: string;
  /** Default model to use */
  model?: GeminiModel;
  /** Global system instruction for all requests */
  systemInstruction?: string;
  /** Sampling temperature (0.0 - 2.0) */
  temperature?: number;
  /** Nucleus sampling probability */
  topP?: number;
  /** Top-k sampling parameter */
  topK?: number;
  /** Maximum number of tokens to generate */
  maxOutputTokens?: number;
  /** Sequences where the API will stop generating */
  stopSequences?: string[];
  /** Default safety settings or preset name */
  safetySettings?: SafetySetting[] | keyof typeof SafetyPresets;
}

/**
 * Options for an individual request.
 */
export interface AskOptions {
  /** Override the default model */
  model?: GeminiModel;
  /** Override or provide a system instruction */
  systemInstruction?: string;
  /** Override the default temperature */
  temperature?: number;
  /** JSON Schema for structured output (can be a raw object schema) */
  schema?: Record<string, unknown>;
  /**
   * Media to include in the prompt.
   * Can be local file paths, file URIs, or base64 data.
   */
  media?: string | (string | { data: string; mimeType: string })[];
  /** Whether to include the model's "thinking" process (Gemini 2.5+ models) */
  includeThoughts?: boolean;
  /** Enable Google Search grounding */
  useSearch?: boolean;
  /** Enable Google Maps grounding */
  useMaps?: boolean;
  /** Enable code execution capabilities */
  useCodeExecution?: boolean;
  /** Enable computer use capabilities (Gemini 2.5+ preview) */
  useComputerUse?: boolean;
  /** Enable file search capabilities (Gemini API specific) */
  useFileSearch?: boolean;
  /** MCP Servers to connect to */
  mcpServers?: McpServer[];
  /** URL context retrieval */
  urlContext?: string[];
  /** Dynamic retrieval configuration threshold (0.0 - 1.0) */
  dynamicRetrievalThreshold?: number;
  /** Custom function tools */
  tools?: Tool[];
  /** Safety settings for this request */
  safetySettings?: SafetySetting[] | keyof typeof SafetyPresets;
  /** CachedContent object to use */
  cachedContent?: GenAICachedContent;
}

/**
 * Unified response format from Gemini Pool.
 */
export interface GeminiResponse {
  /** The generated text response */
  text: string;
  /** The parsed JSON data (if schema was provided) */
  data?: unknown;
  /** The model's reasoning/thoughts (if requested) */
  thoughts?: string;
  /** Token usage statistics */
  usage: {
    promptTokens: number;
    candidatesTokens: number;
    totalTokens: number;
  };
  /** The raw response from the Google SDK */
  raw: GenerateContentResponse;
}

/**
 * Response for streaming requests.
 */
export interface GeminiStreamResponse {
  /** Iterable stream of chunks */
  stream: AsyncIterable<GenerateContentResponse>;
  /** Final aggregated response (available after stream completes) */
  response: Promise<GeminiResponse>;
}

/**
 * Benchmarking results for a specific model.
 */
export interface BenchmarkResult {
  model: string;
  latencyMs: number;
  tokensPerSec: number;
  promptTokens: number;
  completionTokens: number;
  success: boolean;
  error?: string;
}

/**
 * Parameters for creating a context cache.
 */
export interface CreateCacheOptions {
  model: string;
  contents: Content[];
  systemInstruction?: string;
  ttlSeconds?: number;
  displayName?: string;
}

/**
 * Embedding result.
 */
export interface EmbeddingResult {
  values: number[];
}
