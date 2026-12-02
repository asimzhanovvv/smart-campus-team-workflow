/**
 * Adapter interface and a mock implementation.
 *
 * MockExplainAdapter is clearly a mock: it builds the explanation
 * deterministically from the reason codes using templates. It supports
 * a simulation mode for testing failure paths. No real API is called.
 */
import type { ReasonCode } from './contract';

export interface ExplainAdapter {
  explain(prompt: string, signal?: AbortSignal): Promise<unknown>;
}

export type SimulationMode = 'normal' | 'slow' | 'error' | 'no-key' | 'bad-output';

const TEMPLATES: Record<ReasonCode, string> = {
  AVAILABLE: 'The room is available for the requested interval with no conflicts.',
  INVALID_INTERVAL: 'The requested start and end times do not form a valid interval.',
  PAST_START: 'The requested start time is at or before the current time.',
  TOO_LONG: 'The requested duration exceeds the maximum of 120 minutes.',
  ROOM_BLOCKED: 'The room is currently blocked and cannot be booked.',
  OVERLAP: 'The requested interval overlaps an existing booking.',
};

function buildFromCodes(codes: ReasonCode[]): string {
  if (codes.includes('AVAILABLE')) {
    return TEMPLATES.AVAILABLE;
  }
  const parts: string[] = [];
  for (const code of codes) {
    if (code !== 'AVAILABLE') parts.push(TEMPLATES[code]);
  }
  return parts.join(' ');
}

// This adapter is a mock for testing and offline use. It does not call any API.
export class MockExplainAdapter implements ExplainAdapter {
  private readonly mode: SimulationMode;
  private readonly delayMs: number;

  constructor(mode: SimulationMode = 'normal', delayMs = 100) {
    this.mode = mode;
    this.delayMs = delayMs;
  }

  async explain(prompt: string, signal?: AbortSignal): Promise<unknown> {
    if (this.mode === 'no-key') {
      throw new Error('Missing API key (mock).');
    }
    if (this.mode === 'error') {
      throw new Error('Simulated adapter failure.');
    }

    const delay = this.mode === 'slow' ? this.delayMs * 20 : this.delayMs;
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(resolve, delay);
      if (signal) {
        signal.addEventListener('abort', () => {
          clearTimeout(timer);
          reject(new DOMException('Aborted', 'AbortError'));
        }, { once: true });
      }
    });

    if (signal?.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }

    if (this.mode === 'bad-output') {
      return { explanation: 'This room is totally unavailable and the model says hi!!! <b>bold</b> *markdown* too. Third sentence here. Fourth.' };
    }

    const codes = this.extractCodes(prompt);
    const text = buildFromCodes(codes);
    return { explanation: text };
  }

  private extractCodes(prompt: string): ReasonCode[] {
    const match = /"reasonCodes":\s*\[([^\]]*)\]/.exec(prompt);
    if (!match) return ['AVAILABLE'];
    const raw = match[1];
    const codes: ReasonCode[] = [];
    const allowed: ReasonCode[] = ['AVAILABLE', 'INVALID_INTERVAL', 'PAST_START', 'TOO_LONG', 'ROOM_BLOCKED', 'OVERLAP'];
    for (const token of raw.split(',')) {
      const t = token.replace(/"/g, '').trim();
      if (allowed.includes(t as ReasonCode)) {
        codes.push(t as ReasonCode);
      }
    }
    return codes.length > 0 ? codes : ['AVAILABLE'];
  }
}
