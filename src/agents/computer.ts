import { Gemini } from '../client.js';
import { GeminiResponse } from '../types/index.js';

/**
 * Agent specialized in UI automation and computer interaction.
 * Currently uses the Gemini 2.5 Computer Use preview.
 */
export class ComputerAgent {
  constructor(private client: Gemini) {}

  /**
   * Generates next UI actions based on a natural language instruction and optional screenshot.
   * @param instruction The task to perform (e.g., "Find the cheapest flight to Paris").
   * @param screenshotPath Optional path to a screenshot for visual context.
   */
  async executeTask(instruction: string, screenshotPath?: string): Promise<GeminiResponse> {
    const prompt = `Task: ${instruction}
    Analyze the screen and generate the next set of UI actions (clicks, typing, etc.) 
    to move towards completing the task.`;

    const media = screenshotPath ? [screenshotPath] : [];

    try {
      return await this.client.ask(prompt, {
        model: 'gemini-2.5-flash',
        media,
      });
    } catch (error) {
      throw new Error(`Computer Agent failed for task "${instruction}"`, { cause: error });
    }
  }
}
