import { describe, it, expect, vi, beforeEach } from 'vitest';
import { Gemini } from '../src/index.js';

// Mock the SDK
vi.mock('@google/genai', () => {
  const GoogleGenAI = vi.fn().mockImplementation(function (this: any) {
    this.models = {
      generateContent: vi.fn().mockResolvedValue({
        text: 'Mock Response',
        usageMetadata: {
          promptTokenCount: 10,
          candidatesTokenCount: 20,
          totalTokenCount: 30,
        },
      }),
      generateContentStream: vi.fn().mockResolvedValue([
        { text: 'Chunk 1', usageMetadata: {} },
        { text: 'Chunk 2', usageMetadata: { totalTokenCount: 50 } },
      ]),
      countTokens: vi.fn().mockResolvedValue({ totalTokens: 100 }),
    };
    this.chats = {
      create: vi.fn().mockResolvedValue({
        sendMessage: vi.fn().mockResolvedValue({ text: 'Chat Response' }),
      }),
    };
    this.live = {
      connect: vi.fn().mockResolvedValue({}),
    };
    this.files = {};
    this.caches = {};
    this.tunings = {};
  });

  return {
    GoogleGenAI,
    DynamicRetrievalConfigMode: {
      MODE_DYNAMIC: 'MODE_DYNAMIC',
    },
    HarmCategory: {
      HARM_CATEGORY_HATE_SPEECH: 'HARM_CATEGORY_HATE_SPEECH',
    },
    HarmBlockThreshold: {
      BLOCK_NONE: 'BLOCK_NONE',
    },
    Modality: {
      AUDIO: 'AUDIO',
    },
  };
});

describe('Gemini Client', () => {
  let gemini: Gemini;

  beforeEach(() => {
    process.env.GEMINI_API_KEY = 'test-key';
    gemini = new Gemini();
  });

  it('should initialize with environment variable', () => {
    expect(gemini).toBeDefined();
  });

  it('should handle basic ask', async () => {
    const res = await gemini.ask('Hello');
    expect(res.text).toBe('Mock Response');
    expect(res.usage.totalTokens).toBe(30);
  });

  it('should handle thinking models', async () => {
    const res = await gemini.think('Solve math');
    expect(res.text).toBe('Mock Response');
  });

  it('should count tokens', async () => {
    const res = await gemini.countTokens('Test prompt');
    expect(res.totalTokens).toBe(100);
  });

  it('should create a chat session and send messages', async () => {
    const chat = await gemini.createChat();
    const res = await chat.send('Hi');
    expect(res.text).toBe('Chat Response');
  });
});
