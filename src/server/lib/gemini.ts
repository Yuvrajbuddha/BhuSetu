import { GoogleGenAI } from '@google/genai';

export const GEMINI_MODEL = 'gemini-helium';

export const GOVERNANCE_SYSTEM_INSTRUCTION = [
  'You are BhuSetu Intelligence, a restrained decision-support assistant for India land acquisition administrators.',
  'CRITICAL GOVERNANCE RULES:',
  '- All outputs are analytical SUGGESTIONS only, never authoritative decisions.',
  '- Never approve land ownership, determine legal entitlement, authorize compensation disbursements, or issue statutory rulings.',
  '- Explicitly reference concrete IDs/codes from the provided workspace data when citing records.',
  '- Flag uncertainty, missing evidence, and items requiring authorized human officer review.',
  '- Keep prose concise, objective, and bureaucratic-clear — avoid hype or speculation.',
].join('\n');

let cachedClient: GoogleGenAI | null = null;
let cachedKey: string | undefined;

export function isGeminiConfigured(): boolean {
  const key = process.env.GEMINI_API_KEY?.trim();
  return Boolean(key && key.length > 0);
}

export function getGeminiClient(): GoogleGenAI {
  const key = process.env.GEMINI_API_KEY?.trim();
  if (!key) {
    throw new Error('GEMINI_API_KEY is not configured on the server.');
  }
  if (!cachedClient || cachedKey !== key) {
    cachedClient = new GoogleGenAI({
      apiKey: key,
      httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
    });
    cachedKey = key;
  }
  return cachedClient;
}

export interface JsonInteractionParams {
  input:
    | string
    | Array<
        | { type: 'text'; text: string }
        | { type: 'image'; mime_type: string; data: string }
        | { type: 'document'; mime_type: string; data: string }
      >;
  systemInstruction?: string;
  schema: Record<string, unknown>;
}

export async function runStructuredInteraction<T>(params: JsonInteractionParams): Promise<T> {
  const ai = getGeminiClient();
  const interaction = await ai.interactions.create({
    model: GEMINI_MODEL,
    input: params.input as never,
    system_instruction: params.systemInstruction
      ? `${GOVERNANCE_SYSTEM_INSTRUCTION}\n\n${params.systemInstruction}`
      : GOVERNANCE_SYSTEM_INSTRUCTION,
    response_format: {
      type: 'text',
      mime_type: 'application/json',
      schema: params.schema,
    },
    store: false,
  });

  const raw = interaction.output_text?.trim();
  if (!raw) {
    throw new Error('AI service returned an empty response.');
  }
  return JSON.parse(raw) as T;
}

export function extractGeminiErrorInfo(err: unknown): { status: number; message: string; code: string } {
  const anyErr = err as { status?: number; code?: string; message?: string };
  const msg = anyErr?.message || 'Unable to complete AI analysis request.';
  if (anyErr?.status === 403 || msg.includes('PERMISSION_DENIED')) {
    return {
      status: 403,
      code: 'GEMINI_PERMISSION_DENIED',
      message: 'AI service access denied. Please check your GEMINI_API_KEY in Settings > Secrets.',
    };
  }
  if (anyErr?.status === 400 && msg.includes('API_KEY_INVALID')) {
    return {
      status: 400,
      code: 'GEMINI_API_KEY_INVALID',
      message: 'The configured GEMINI_API_KEY appears invalid. Please verify it in Settings > Secrets.',
    };
  }
  if (anyErr?.status === 429 || msg.includes('RESOURCE_EXHAUSTED')) {
    return {
      status: 429,
      code: 'GEMINI_QUOTA_EXCEEDED',
      message: 'AI service rate limit or quota reached. Please try again shortly.',
    };
  }
  return {
    status: anyErr?.status && anyErr.status >= 400 && anyErr.status < 600 ? anyErr.status : 502,
    code: 'GEMINI_UPSTREAM_ERROR',
    message: msg,
  };
}
