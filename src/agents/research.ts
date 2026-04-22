import { Gemini } from '../client.js';
import { GeminiResponse } from '../types/index.js';

/**
 * Agent specialized in deep research using Google Search grounding.
 */
export class ResearchAgent {
  constructor(private client: Gemini) {}

  /**
   * Performs deep research on a given topic.
   * @param topic The research subject.
   */
  async research(topic: string): Promise<GeminiResponse> {
    const prompt = `Perform deep research on the following topic: ${topic}. 
    Provide a comprehensive report with citations and key findings.
    Use Google Search to find the most up-to-date information.`;

    try {
      return await this.client.ask(prompt, {
        model: 'gemini-1.5-pro',
        useSearch: true,
      });
    } catch (error) {
      throw new Error(`Research Agent failed for topic "${topic}"`, { cause: error });
    }
  }
}
