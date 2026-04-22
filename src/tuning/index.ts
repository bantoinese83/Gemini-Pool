import { GoogleGenAI } from '@google/genai';

export interface TuningOptions {
  description?: string;
}

/**
 * Manage model tuning jobs and tuned models.
 */
export class TuningManager {
  private client: GoogleGenAI;

  constructor(apiKey: string) {
    this.client = new GoogleGenAI({ apiKey });
  }

  /**
   * Lists existing tuning jobs.
   */
  async list() {
    try {
      const pager = await this.client.tunings.list();
      const jobs = [];
      for await (const job of pager) {
        jobs.push(job);
      }
      return jobs;
    } catch (error) {
      throw new Error('Tuning List Error', { cause: error });
    }
  }

  /**
   * Retrieves metadata for a specific tuning job.
   */
  async get(name: string) {
    try {
      return await this.client.tunings.get({ name });
    } catch (error) {
      throw new Error(`Tuning Get Error for ${name}`, { cause: error });
    }
  }

  /**
   * Creates a new fine-tuning job.
   * @param baseModel The model to tune (e.g., 'gemini-1.5-flash-001')
   * @param trainingData URI to the training data (e.g., 'gs://bucket/data.jsonl')
   * @param options Optional metadata (e.g., description)
   */
  async create(baseModel: string, trainingData: string, options: TuningOptions = {}) {
    try {
      return await this.client.tunings.tune({
        baseModel,
        trainingDataset: {
          gcsUri: trainingData.startsWith('gs://') ? trainingData : undefined,
        },
      });
    } catch (error) {
      if (options.description) {
        console.warn('Description provided but not yet supported by SDK tune() method.');
      }
      throw new Error('Tuning Creation Error', { cause: error });
    }
  }

  /**
   * Cancels an ongoing tuning job.
   */
  async cancel(name: string) {
    try {
      await this.client.tunings.cancel({ name });
    } catch (error) {
      throw new Error(`Tuning Cancel Error for ${name}`, { cause: error });
    }
  }

  /**
   * Helper to wait for a tuning job to complete.
   */
  async waitForCompletion(name: string, intervalMs: number = 10000) {
    while (true) {
      const job = await this.get(name);
      const state = (job as any).state; // SDK types for state are internal enums

      console.log(`Tuning Job ${name} state: ${state}`);

      if (state === 'SUCCEEDED' || state === 'JOB_STATE_SUCCEEDED') return job;
      if (
        state === 'FAILED' ||
        state === 'JOB_STATE_FAILED' ||
        state === 'CANCELLED' ||
        state === 'JOB_STATE_CANCELLED'
      ) {
        throw new Error(`Tuning job ended with state: ${state}`);
      }

      await new Promise((resolve) => setTimeout(resolve, intervalMs));
    }
  }
}
