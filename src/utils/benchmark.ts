import { Gemini } from '../client.js';
import { BenchmarkResult } from '../types/index.js';

export class Benchmark {
  constructor(private client: Gemini) {}

  async compareModels(models: string[], prompt: string): Promise<BenchmarkResult[]> {
    const results: BenchmarkResult[] = [];

    for (const model of models) {
      const start = Date.now();
      try {
        const response = await this.client.ask(prompt, { model });
        const end = Date.now();
        const latency = end - start;
        const tokensPerSec = response.usage.candidatesTokens / (latency / 1000);

        results.push({
          model,
          latencyMs: latency,
          tokensPerSec,
          promptTokens: response.usage.promptTokens,
          completionTokens: response.usage.candidatesTokens,
          success: true,
        });
      } catch (error) {
        const message = error instanceof Error ? error.message : String(error);
        results.push({
          model,
          latencyMs: 0,
          tokensPerSec: 0,
          promptTokens: 0,
          completionTokens: 0,
          success: false,
          error: message,
        });
      }
    }

    return results;
  }

  async testThroughput(
    model: string,
    prompt: string,
    iterations: number = 3,
  ): Promise<BenchmarkResult> {
    let totalLatency = 0;
    let totalCompletionTokens = 0;
    let totalPromptTokens = 0;

    for (let i = 0; i < iterations; i++) {
      const start = Date.now();
      const response = await this.client.ask(prompt, { model });
      const end = Date.now();
      totalLatency += end - start;
      totalCompletionTokens += response.usage.candidatesTokens;
      totalPromptTokens += response.usage.promptTokens;
    }

    const avgLatency = totalLatency / iterations;
    const avgTokensPerSec = totalCompletionTokens / (totalLatency / 1000);

    return {
      model,
      latencyMs: avgLatency,
      tokensPerSec: avgTokensPerSec,
      promptTokens: totalPromptTokens / iterations,
      completionTokens: totalCompletionTokens / iterations,
      success: true,
    };
  }
}
