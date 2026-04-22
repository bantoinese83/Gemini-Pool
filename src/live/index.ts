import { GoogleGenAI, LiveServerMessage, Modality, Session } from '@google/genai';
import { EventEmitter } from 'events';

export interface LiveConfig {
  apiKey: string;
  model?: string;
}

/**
 * Real-time multimodal session wrapper for the new GenAI SDK.
 */
export class LiveSession extends EventEmitter {
  private client: GoogleGenAI;
  private session: Session | null = null;
  private model: string;

  constructor(config: LiveConfig) {
    super();
    this.client = new GoogleGenAI({ apiKey: config.apiKey });
    this.model = config.model || 'gemini-2.0-flash-exp';
  }

  /**
   * Connects to the Gemini Live API via WebSockets.
   */
  async connect() {
    try {
      this.session = await this.client.live.connect({
        model: this.model,
        config: {
          generationConfig: {
            responseModalities: [Modality.AUDIO],
          },
        },
        callbacks: {
          onopen: () => {
            this.emit('open');
            this.emit('ready');
          },
          onmessage: (message: LiveServerMessage) => {
            this.emit('content', message);
            if (message.serverContent?.modelTurn) {
              this.emit('text', message.serverContent.modelTurn.parts?.[0]?.text);
            }
          },
          onerror: (error: unknown) => {
            this.emit('error', error);
          },
          onclose: () => {
            this.emit('close');
          },
        },
      });
    } catch (error) {
      this.emit('error', error);
      throw error;
    }
  }

  /**
   * Sends text input to the live session.
   */
  sendText(text: string) {
    if (!this.session) throw new Error('Session not connected');
    this.session.sendClientContent({
      turns: [{ role: 'user', parts: [{ text }] }],
      turnComplete: true,
    });
  }

  /**
   * Sends audio chunks to the live session.
   */
  sendAudio(base64Audio: string) {
    if (!this.session) throw new Error('Session not connected');
    const buffer = Buffer.from(base64Audio, 'base64');
    this.session.sendRealtimeInput({
      media: {
        data: buffer.toString('base64'),
        mimeType: 'audio/pcm;rate=16000',
      },
    });
  }

  /**
   * Disconnects from the session.
   */
  disconnect() {
    if (this.session) {
      this.session.close();
      this.session = null;
    }
  }
}
