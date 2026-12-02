/**
 * Explain feature — shared contract types and validation.
 *
 * The deterministic checker (src/lib/validation.ts) remains authoritative.
 * This module only produces a human-readable explanation of a decision that
 * was already made; it never changes the status.
 */

export type ReasonCode =
  | 'AVAILABLE'
  | 'INVALID_INTERVAL'
  | 'PAST_START'
  | 'TOO_LONG'
  | 'ROOM_BLOCKED'
  | 'OVERLAP';

export interface ExplainInput {
  roomLabel: string;
  /** HH:MM (24-hour). 24:00 is allowed for end. */
  start: string;
  /** HH:MM (24-hour). 24:00 is allowed for end. */
  end: string;
  isAvailable: boolean;
  reasonCodes: ReasonCode[];
  /** Optional student question; treated as untrusted data. */
  question?: string;
}

export interface ExplainOutput {
  explanation: string;
}

export interface ValidationError {
  field: string;
  message: string;
}

const HHMM_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const HHMM_END_RE = /^([01]\d|2[0-3]):[0-5]\d$|^24:00$/;

const FORBIDDEN_AVAILABLE = [
  'unavailable',
  'cannot be booked',
  "can't be booked",
  'cannot book',
  "can't book",
  'not available',
  'is blocked',
  'overlaps',
];
const FORBIDDEN_UNAVAILABLE = ['is available', 'can be booked', 'is free', 'you can book', 'can book it', 'no conflicts'];

function hasHtmlOrMarkdown(text: string): boolean {
  if (/<[a-z/][^>]*>/i.test(text)) return true;
  if (/\*\*|__|^\s*#{1,6}\s|`[^`]*`|\[[^\]]+\]\([^)]+\)/m.test(text)) return true;
  return false;
}

function countSentences(text: string): number {
  const trimmed = text.trim();
  if (trimmed.length === 0) return 0;
  const parts = trimmed.split(/[.!?]+/).map((s) => s.trim()).filter(Boolean);
  return parts.length;
}

export function validateInput(input: unknown): { ok: true; value: ExplainInput } | { ok: false; error: ValidationError } {
  if (typeof input !== 'object' || input === null) {
    return { ok: false, error: { field: 'input', message: 'Input must be an object.' } };
  }
  const r = input as Record<string, unknown>;

  const roomLabel = r.roomLabel;
  if (typeof roomLabel !== 'string' || roomLabel.trim() === '' || roomLabel.length > 40) {
    return { ok: false, error: { field: 'roomLabel', message: 'roomLabel must be a non-empty string of at most 40 characters.' } };
  }

  const start = r.start;
  if (typeof start !== 'string' || !HHMM_RE.test(start)) {
    return { ok: false, error: { field: 'start', message: 'start must be HH:MM (00:00-23:59).' } };
  }

  const end = r.end;
  if (typeof end !== 'string' || !HHMM_END_RE.test(end)) {
    return { ok: false, error: { field: 'end', message: 'end must be HH:MM (00:00-24:00).' } };
  }

  const isAvailable = r.isAvailable;
  if (typeof isAvailable !== 'boolean') {
    return { ok: false, error: { field: 'isAvailable', message: 'isAvailable must be a boolean.' } };
  }

  const reasonCodes = r.reasonCodes;
  if (!Array.isArray(reasonCodes) || reasonCodes.length === 0) {
    return { ok: false, error: { field: 'reasonCodes', message: 'reasonCodes must be a non-empty array.' } };
  }
  const allowed: ReasonCode[] = ['AVAILABLE', 'INVALID_INTERVAL', 'PAST_START', 'TOO_LONG', 'ROOM_BLOCKED', 'OVERLAP'];
  for (const code of reasonCodes) {
    if (typeof code !== 'string' || !allowed.includes(code as ReasonCode)) {
      return { ok: false, error: { field: 'reasonCodes', message: `Invalid reason code: ${String(code)}.` } };
    }
  }

  const codes = reasonCodes as ReasonCode[];
  const hasAvailable = codes.includes('AVAILABLE');
  const hasNonAvailable = codes.some((c) => c !== 'AVAILABLE');
  if (isAvailable && hasNonAvailable) {
    return { ok: false, error: { field: 'reasonCodes', message: 'When isAvailable is true, only AVAILABLE is allowed.' } };
  }
  if (!isAvailable && hasAvailable) {
    return { ok: false, error: { field: 'reasonCodes', message: 'When isAvailable is false, AVAILABLE is not allowed.' } };
  }

  const question = r.question;
  if (question !== undefined) {
    if (typeof question !== 'string') {
      return { ok: false, error: { field: 'question', message: 'question must be a string when provided.' } };
    }
    if (question.length > 200) {
      return { ok: false, error: { field: 'question', message: 'question must be at most 200 characters.' } };
    }
  }

  const value: ExplainInput = {
    roomLabel: roomLabel.trim(),
    start,
    end,
    isAvailable,
    reasonCodes: codes,
    ...(question !== undefined ? { question } : {}),
  };
  return { ok: true, value };
}

export function validateOutput(output: unknown, expectedAvailable: boolean): { ok: true; value: ExplainOutput } | { ok: false; error: ValidationError } {
  if (typeof output !== 'object' || output === null) {
    return { ok: false, error: { field: 'output', message: 'Output must be an object.' } };
  }
  const r = output as Record<string, unknown>;
  const explanation = r.explanation;
  if (typeof explanation !== 'string') {
    return { ok: false, error: { field: 'explanation', message: 'explanation must be a string.' } };
  }
  const trimmed = explanation.trim();
  if (trimmed.length < 1 || trimmed.length > 280) {
    return { ok: false, error: { field: 'explanation', message: 'explanation must be 1-280 characters.' } };
  }
  if (countSentences(trimmed) > 2) {
    return { ok: false, error: { field: 'explanation', message: 'explanation must be at most two sentences.' } };
  }
  if (hasHtmlOrMarkdown(trimmed)) {
    return { ok: false, error: { field: 'explanation', message: 'explanation must not contain HTML or markdown.' } };
  }
  const lower = trimmed.toLowerCase().replace(/[\u2018\u2019\u201b]/g, "'");
  if (expectedAvailable) {
    for (const forbidden of FORBIDDEN_AVAILABLE) {
      if (lower.includes(forbidden)) {
        return { ok: false, error: { field: 'explanation', message: `explanation must not claim unavailable status ("${forbidden}").` } };
      }
    }
  } else {
    for (const forbidden of FORBIDDEN_UNAVAILABLE) {
      if (lower.includes(forbidden)) {
        return { ok: false, error: { field: 'explanation', message: `explanation must not claim available status ("${forbidden}").` } };
      }
    }
  }
  return { ok: true, value: { explanation: trimmed } };
}
