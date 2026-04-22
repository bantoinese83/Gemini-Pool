import { GoogleGenAI } from '@google/genai';
import { EmbeddingResult } from '../types/index.js';

export class Embeddings {
  private client: GoogleGenAI;

  constructor(apiKey: string) {
    this.client = new GoogleGenAI({ apiKey });
  }

  /**
   * Generates embeddings for the given text.
   */
  async embed(text: string, model: string = 'text-embedding-004'): Promise<EmbeddingResult> {
    try {
      const result = await this.client.models.embedContent({
        model,
        contents: [{ parts: [{ text }] }],
      });
      return {
        values: result.embeddings?.[0]?.values || [],
      };
    } catch (error) {
      throw new Error(`Embedding Error for model ${model}`, { cause: error });
    }
  }

  /**
   * Generates embeddings for multiple texts.
   */
  async batchEmbed(
    texts: string[],
    model: string = 'text-embedding-004',
  ): Promise<EmbeddingResult[]> {
    try {
      const result = await this.client.models.embedContent({
        model,
        contents: texts.map((text) => ({ parts: [{ text }] })),
      });
      return result.embeddings?.map((e) => ({ values: e.values || [] })) || [];
    } catch (error) {
      throw new Error(`Batch Embedding Error for model ${model}`, { cause: error });
    }
  }
}
