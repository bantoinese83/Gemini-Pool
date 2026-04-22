import {
  GoogleGenAI,
  Part,
  Tool,
  GenerateContentResponse,
  DynamicRetrievalConfigMode,
} from '@google/genai';
import * as fs from 'fs';
import mime from 'mime-types';
import {
  GeminiConfig,
  AskOptions,
  GeminiResponse,
  GeminiStreamResponse,
  SafetyPresets,
  SafetySetting,
} from './types/index.js';
import { FileManager } from './files/index.js';
import { ResearchAgent } from './agents/research.js';
import { ComputerAgent } from './agents/computer.js';
import { LiveSession } from './live/index.js';
import { Benchmark } from './utils/benchmark.js';
import { CacheManager } from './caching/index.js';
import { Embeddings } from './embeddings/index.js';
import { TuningManager } from './tuning/index.js';

/**
 * The main Gemini client for easy AI orchestration.
 */
export class Gemini {
  public client: GoogleGenAI;
  private defaultModel: string;
  private config: GeminiConfig;

  /** Handle large file uploads (up to 2GB) */
  public files: FileManager;
  /** Perform deep research with Google Search */
  public research: ResearchAgent;
  /** Automate UI tasks (Preview) */
  public computer: ComputerAgent;
  /** Real-time multimodal session (WebSockets) */
  public live: LiveSession;
  /** Performance benchmarking tools */
  public benchmark: Benchmark;
  /** Manage context caching for long-context efficiency */
  public caching: CacheManager;
  /** Generate and manage embeddings */
  public embeddings: Embeddings;
  /** Manage model tuning jobs */
  public tuning: TuningManager;

  constructor(apiKeyOrConfig?: string | GeminiConfig) {
    let apiKey: string | undefined;

    if (!apiKeyOrConfig) {
      apiKey = process.env.GEMINI_API_KEY;
      this.config = { apiKey: apiKey || '' };
    } else if (typeof apiKeyOrConfig === 'string') {
      this.config = { apiKey: apiKeyOrConfig };
      apiKey = apiKeyOrConfig;
    } else {
      this.config = apiKeyOrConfig;
      apiKey = apiKeyOrConfig.apiKey;
    }

    if (!apiKey) {
      throw new Error(
        'Gemini API Key is required. Provide it in the constructor or set the GEMINI_API_KEY environment variable. Get one at https://aistudio.google.com/app/apikey',
      );
    }

    this.client = new GoogleGenAI({ apiKey });
    this.defaultModel = this.config.model || 'gemini-2.5-flash';
    this.files = new FileManager(apiKey);
    this.research = new ResearchAgent(this);
    this.computer = new ComputerAgent(this);
    this.live = new LiveSession({ apiKey });
    this.benchmark = new Benchmark(this);
    this.caching = new CacheManager(apiKey);
    this.embeddings = new Embeddings(apiKey);
    this.tuning = new TuningManager(apiKey);
  }

  /**
   * Internal helper to build the tools array from options.
   */
  private buildTools(options: AskOptions): Tool[] | undefined {
    const tools: Tool[] = [];

    if (options.useSearch) {
      tools.push({ googleSearch: {} });
    }
    if (options.useCodeExecution) {
      tools.push({ codeExecution: {} });
    }
    if (options.useMaps) {
      tools.push({ googleMaps: {} });
    }
    if (options.useComputerUse) {
      tools.push({ computerUse: {} });
    }
    if (options.useFileSearch) {
      tools.push({ fileSearch: {} });
    }
    if (options.mcpServers) {
      tools.push({ mcpServers: options.mcpServers });
    }
    if (options.urlContext) {
      tools.push({ urlContext: { entries: options.urlContext.map((url) => ({ url })) } });
    }
    if (options.dynamicRetrievalThreshold !== undefined) {
      tools.push({
        googleSearchRetrieval: {
          dynamicRetrievalConfig: {
            mode: DynamicRetrievalConfigMode.MODE_DYNAMIC,
            dynamicThreshold: options.dynamicRetrievalThreshold,
          },
        },
      });
    }
    if (options.tools) {
      tools.push(...options.tools);
    }

    return tools.length > 0 ? tools : undefined;
  }

  /**
   * Resolves safety settings from presets or direct config.
   */
  private resolveSafety(
    settings?: SafetySetting[] | keyof typeof SafetyPresets,
  ): SafetySetting[] | undefined {
    if (!settings) return undefined;
    if (typeof settings === 'string') {
      return SafetyPresets[settings] as SafetySetting[];
    }
    return settings;
  }

  /**
   * Resolves media inputs into SDK Parts.
   */
  private async resolveMedia(media: AskOptions['media']): Promise<Part[]> {
    if (!media) return [];
    const mediaArray = Array.isArray(media) ? media : [media];
    const parts: Part[] = [];

    for (const item of mediaArray) {
      if (typeof item === 'string') {
        if (item.startsWith('http') || item.startsWith('gs://')) {
          // It's a URI
          parts.push({
            fileData: { fileUri: item, mimeType: mime.lookup(item) || 'application/octet-stream' },
          });
        } else if (fs.existsSync(item)) {
          // It's a local file path
          const data = fs.readFileSync(item).toString('base64');
          parts.push({
            inlineData: { data, mimeType: mime.lookup(item) || 'application/octet-stream' },
          });
        } else {
          // Treat as text
          parts.push({ text: item });
        }
      } else {
        // Base64 data object
        parts.push({ inlineData: item });
      }
    }
    return parts;
  }

  /**
   * Simple one-off request to the model.
   */
  async ask(prompt: string, options: AskOptions = {}): Promise<GeminiResponse> {
    const modelName = options.model || this.defaultModel;
    const tools = this.buildTools(options);
    const mediaParts = await this.resolveMedia(options.media);
    const contents: Part[] = [...mediaParts, { text: prompt }];

    try {
      const result = await this.client.models.generateContent({
        model: modelName,
        contents,
        config: {
          systemInstruction: options.systemInstruction || this.config.systemInstruction,
          temperature: options.temperature ?? this.config.temperature,
          topP: this.config.topP,
          topK: this.config.topK,
          maxOutputTokens: this.config.maxOutputTokens,
          stopSequences: this.config.stopSequences,
          safetySettings: this.resolveSafety(options.safetySettings || this.config.safetySettings),
          cachedContent: options.cachedContent?.name,
          responseMimeType: options.schema ? 'application/json' : undefined,
          responseSchema: options.schema,
          tools,
        },
      });

      const response = result;
      let data: unknown = undefined;
      if (options.schema && response.text) {
        try {
          data = JSON.parse(response.text);
        } catch (e) {
          console.warn('Failed to parse structured response:', e);
        }
      }

      return {
        text: response.text || '',
        data,
        usage: {
          promptTokens: response.usageMetadata?.promptTokenCount || 0,
          candidatesTokens: response.usageMetadata?.candidatesTokenCount || 0,
          totalTokens: response.usageMetadata?.totalTokenCount || 0,
        },
        raw: response,
      };
    } catch (error) {
      throw new Error('Gemini API Error', { cause: error });
    }
  }

  /**
   * Generates a streaming response from the model.
   */
  async askStream(prompt: string, options: AskOptions = {}): Promise<GeminiStreamResponse> {
    const modelName = options.model || this.defaultModel;
    const tools = this.buildTools(options);
    const mediaParts = await this.resolveMedia(options.media);
    const contents: Part[] = [...mediaParts, { text: prompt }];

    try {
      const iterable = await this.client.models.generateContentStream({
        model: modelName,
        contents,
        config: {
          systemInstruction: options.systemInstruction || this.config.systemInstruction,
          temperature: options.temperature ?? this.config.temperature,
          topP: this.config.topP,
          topK: this.config.topK,
          maxOutputTokens: this.config.maxOutputTokens,
          safetySettings: this.resolveSafety(options.safetySettings || this.config.safetySettings),
          cachedContent: options.cachedContent?.name,
          tools,
        },
      });

      const responsePromise = (async () => {
        let finalResponse: GenerateContentResponse | null = null;
        for await (const chunk of iterable) {
          finalResponse = chunk;
        }
        if (!finalResponse) throw new Error('No response from stream');

        let data: unknown = undefined;
        if (options.schema && finalResponse.text) {
          try {
            data = JSON.parse(finalResponse.text);
          } catch (e) {
            console.warn('Failed to parse structured response:', e);
          }
        }

        return {
          text: finalResponse.text || '',
          data,
          usage: {
            promptTokens: finalResponse.usageMetadata?.promptTokenCount || 0,
            candidatesTokens: finalResponse.usageMetadata?.candidatesTokenCount || 0,
            totalTokens: finalResponse.usageMetadata?.totalTokenCount || 0,
          },
          raw: finalResponse,
        };
      })();

      return {
        stream: iterable,
        response: responsePromise,
      };
    } catch (error) {
      throw new Error('Gemini Stream Error', { cause: error });
    }
  }

  /**
   * Counts tokens for a given prompt and media.
   */
  async countTokens(prompt: string, options: AskOptions = {}) {
    const modelName = options.model || this.defaultModel;
    const mediaParts = await this.resolveMedia(options.media);
    const contents: Part[] = [...mediaParts, { text: prompt }];

    try {
      return await this.client.models.countTokens({
        model: modelName,
        contents,
      });
    } catch (error) {
      throw new Error('Token Count Error', { cause: error });
    }
  }

  /**
   * Specifically for thinking/reasoning models (Gemini 2.5+).
   */
  async think(prompt: string, options: AskOptions = {}): Promise<GeminiResponse> {
    return this.ask(prompt, {
      ...options,
      model: options.model || 'gemini-2.5-pro',
    });
  }

  /**
   * Specifically for thinking/reasoning models with streaming support.
   */
  async thinkStream(prompt: string, options: AskOptions = {}): Promise<GeminiStreamResponse> {
    return this.askStream(prompt, {
      ...options,
      model: options.model || 'gemini-2.5-pro',
    });
  }

  /**
   * Performs Attributed Question Answering (AQA) with citations.
   */
  async ground(prompt: string, options: AskOptions = {}): Promise<GeminiResponse> {
    return this.ask(prompt, {
      ...options,
      model: options.model || 'aqa',
    });
  }

  /**
   * Starts a stateful chat session.
   */
  async createChat(options: AskOptions = {}) {
    const chat = await this.client.chats.create({
      model: options.model || this.defaultModel,
      config: {
        systemInstruction: options.systemInstruction || this.config.systemInstruction,
        temperature: options.temperature ?? this.config.temperature,
        safetySettings: this.resolveSafety(options.safetySettings || this.config.safetySettings),
        tools: this.buildTools(options),
      },
    });

    return {
      send: async (text: string) => {
        const result = await chat.sendMessage({ message: text });
        return {
          text: result.text || '',
          raw: result,
        };
      },
    };
  }
}
