/**
 * explainAvailability — orchestrates validation, adapter call, timeout,
 * output validation, and a deterministic fallback on any failure.
 *
 * It never throws and never changes the confirmed status.
 */
import type { ExplainInput, ExplainOutput } from './contract';
import { validateInput, validateOutput } from './contract';
import { buildPrompt } from './prompt';
import type { ExplainAdapter } from './adapter';

export type ExplainResult =
  | { ok: true; explanation: string }
  | { ok: false; fallback: string; error: string };

export interface ExplainOptions {
  timeoutMs?: number;
}

function fallbackFor(isAvailable: boolean, roomLabel: string): string {
  return isAvailable
    ? `${roomLabel} is available for the requested interval.`
    : `${roomLabel} is not available for the requested interval.`;
}

export async function explainAvailability(
  input: ExplainInput,
  adapter: ExplainAdapter,
  options: ExplainOptions = {},
): Promise<ExplainResult> {
  const timeoutMs = options.timeoutMs ?? 3000;

  const checked = validateInput(input);
  if (!checked.ok) {
    return {
      ok: false,
      fallback: fallbackFor(input.isAvailable, input.roomLabel ?? 'The room'),
      error: checked.error.message,
    };
  }
  const validInput = checked.value;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const prompt = buildPrompt(validInput);
    const raw = await adapter.explain(prompt, controller.signal);
    const checkedOut = validateOutput(raw, validInput.isAvailable);
    if (!checkedOut.ok) {
      return {
        ok: false,
        fallback: fallbackFor(validInput.isAvailable, validInput.roomLabel),
        error: checkedOut.error.message,
      };
    }
    const output: ExplainOutput = checkedOut.value;
    return { ok: true, explanation: output.explanation };
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Unknown error.';
    return {
      ok: false,
      fallback: fallbackFor(validInput.isAvailable, validInput.roomLabel),
      error: message,
    };
  } finally {
    clearTimeout(timer);
  }
}
