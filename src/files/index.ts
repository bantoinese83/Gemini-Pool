import { GoogleGenAI } from '@google/genai';
import * as fs from 'fs';
import * as path from 'path';

/**
 * Robust file management for Gemini Pool.
 */
export class FileManager {
  private client: GoogleGenAI;

  constructor(apiKey: string) {
    this.client = new GoogleGenAI({ apiKey });
  }

  /**
   * Uploads a local file.
   */
  async upload(filePath: string, displayName?: string) {
    const absolutePath = path.resolve(filePath);
    if (!fs.existsSync(absolutePath)) {
      throw new Error(`File not found: ${absolutePath}`);
    }

    try {
      const response = await this.client.files.upload({
        file: absolutePath,
        config: {
          displayName: displayName || path.basename(filePath),
        },
      });

      let file = response;
      while (file.state === 'PROCESSING') {
        await new Promise((resolve) => setTimeout(resolve, 2000));
        file = await this.client.files.get({ name: file.name! });
      }

      if (file.state === 'FAILED') {
        throw new Error(`File processing failed: ${file.name}`);
      }

      return file;
    } catch (error) {
      throw new Error('File Upload Error', { cause: error });
    }
  }

  /**
   * Lists files.
   */
  async list() {
    try {
      const pager = await this.client.files.list();
      const files = [];
      for await (const file of pager) {
        files.push(file);
      }
      return files;
    } catch (error) {
      throw new Error('File List Error', { cause: error });
    }
  }

  /**
   * Deletes a file.
   */
  async delete(name: string) {
    try {
      await this.client.files.delete({ name });
    } catch (error) {
      throw new Error('File Delete Error', { cause: error });
    }
  }

  /**
   * Gets metadata for an uploaded file.
   */
  async get(name: string) {
    try {
      return await this.client.files.get({ name });
    } catch (error) {
      throw new Error('File Get Error', { cause: error });
    }
  }
}
