import { GoogleGenAI, CachedContent } from '@google/genai';
import { CreateCacheOptions } from '../types/index.js';

/**
 * Manage context caching for long-context efficiency.
 */
export class CacheManager {
  private client: GoogleGenAI;

  constructor(apiKey: string) {
    this.client = new GoogleGenAI({ apiKey });
  }

  /**
   * Creates a new context cache.
   */
  async create(options: CreateCacheOptions): Promise<CachedContent> {
    try {
      return await this.client.caches.create({
        model: options.model,
        config: {
          contents: options.contents,
          systemInstruction: options.systemInstruction,
          displayName: options.displayName,
          ttl: options.ttlSeconds ? `${options.ttlSeconds}s` : undefined,
        },
      });
    } catch (error) {
      throw new Error(`Cache Creation Error for model ${options.model}`, { cause: error });
    }
  }

  /**
   * Lists all existing caches.
   */
  async list(): Promise<CachedContent[]> {
    try {
      const pager = await this.client.caches.list();
      const caches = [];
      for await (const cache of pager) {
        caches.push(cache);
      }
      return caches;
    } catch (error) {
      throw new Error('Cache List Error', { cause: error });
    }
  }

  /**
   * Retrieves metadata for a specific cache.
   */
  async get(name: string): Promise<CachedContent> {
    try {
      return await this.client.caches.get({ name });
    } catch (error) {
      throw new Error(`Cache Get Error for ${name}`, { cause: error });
    }
  }

  /**
   * Deletes a specific cache.
   */
  async delete(name: string): Promise<void> {
    try {
      await this.client.caches.delete({ name });
    } catch (error) {
      throw new Error(`Cache Delete Error for ${name}`, { cause: error });
    }
  }

  /**
   * Updates the TTL of a specific cache.
   */
  async updateTtl(name: string, ttlSeconds: number): Promise<CachedContent> {
    try {
      return await this.client.caches.update({
        name,
        config: {
          ttl: `${ttlSeconds}s`,
        },
      });
    } catch (error) {
      throw new Error(`Cache Update Error for ${name}`, { cause: error });
    }
  }
}
