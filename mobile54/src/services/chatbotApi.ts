import { AppLanguage } from '../theme';

const DEFAULT_N8N_CHATBOT_URL =
  'https://unsynchronized-authoritatively-jerrie.ngrok-free.dev/webhook/55afee34-2ae9-464b-ac18-ab789ad5bde2';
const CHATBOT_URL = process.env.EXPO_PUBLIC_N8N_CHATBOT_URL?.trim() || DEFAULT_N8N_CHATBOT_URL;
const REQUEST_TIMEOUT_MS = 20000;
const CHATBOT_SOURCE = 'EIS_ANDROID_APP';

export type ChatbotRequestPayload = {
  message: string;
  userId?: string | number | null;
  phoneNumber?: string | null;
  language?: AppLanguage;
};

export type ChatbotResponse = {
  success: boolean;
  reply: string;
};

export async function sendChatMessageToN8n({
  message,
  userId,
  phoneNumber,
  language,
}: ChatbotRequestPayload): Promise<ChatbotResponse> {
  if (!CHATBOT_URL) {
    throw new ChatbotApiError('missing-url', 'AI Assistant URL is not configured.');
  }

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    if (__DEV__) {
      console.log('Sending chatbot message', {
        messageLength: message.length,
        userId: userId ?? null,
        phoneNumber: phoneNumber ?? null,
        language,
        source: CHATBOT_SOURCE,
      });
    }

    const resolvedUserId = userId ?? null;
    const resolvedPhoneNumber = phoneNumber ?? null;
    const response = await fetch(CHATBOT_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-source': CHATBOT_SOURCE,
        'ngrok-skip-browser-warning': 'true',
      },
      signal: controller.signal,
      body: JSON.stringify({
        message,
        userId: resolvedUserId,
        phoneNumber: resolvedPhoneNumber,
        sessionId: resolvedUserId ? `eis-user-${resolvedUserId}` : `eis-phone-${resolvedPhoneNumber ?? 'guest'}`,
        language: language ?? 'ar',
        source: CHATBOT_SOURCE,
        sentAt: new Date().toISOString(),
      }),
    });

    const responseText = await response.text().catch(() => '');
    const body = parseJson(responseText);

    if (__DEV__) {
      console.log('Chatbot response', {
        status: response.status,
        ok: response.ok,
        hasBody: Boolean(body),
      });
    }

    if (isFailureBody(body) || !response.ok) {
      throw new ChatbotApiError(
        'request-failed',
        getBodyErrorMessage(body) || `Chatbot request failed with ${response.status}`
      );
    }

    const reply =
      extractReply(body) ??
      (language === 'ar' ? 'لم يصل رد من المساعد.' : 'No reply was received from the assistant.');

    return {
      success: true,
      reply,
    };
  } catch (error) {
    if (error instanceof Error && error.name === 'AbortError') {
      throw new ChatbotApiError('timeout', 'Chatbot request timed out.');
    }

    throw error;
  } finally {
    clearTimeout(timeout);
  }
}

export const sendChatbotMessage = sendChatMessageToN8n;

export class ChatbotApiError extends Error {
  constructor(
    public readonly code: 'missing-url' | 'timeout' | 'request-failed',
    message: string
  ) {
    super(message);
    this.name = 'ChatbotApiError';
  }
}

function parseJson(responseText: string): unknown {
  if (!responseText.trim()) {
    return null;
  }

  try {
    return JSON.parse(responseText) as unknown;
  } catch {
    throw new ChatbotApiError('request-failed', 'Chatbot response was not valid JSON.');
  }
}

function isFailureBody(body: unknown) {
  return Boolean(body && typeof body === 'object' && !Array.isArray(body) && (body as Record<string, unknown>).success === false);
}

function getBodyErrorMessage(body: unknown) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return null;
  }

  const record = body as Record<string, unknown>;
  return firstString(record.message, record.error);
}

function extractReply(body: unknown): string | null {
  const responseBody = Array.isArray(body) ? body[0] : body;

  if (typeof responseBody === 'string') {
    return responseBody.trim() || null;
  }

  if (!responseBody || typeof responseBody !== 'object') {
    return null;
  }

  const record = responseBody as Record<string, unknown>;
  const directReply = firstString(record.reply, record.output, record.text, record.response);
  if (directReply) {
    return directReply;
  }

  const nestedData = record.data;
  if (nestedData && typeof nestedData === 'object') {
    const data = nestedData as Record<string, unknown>;
    return firstString(data.reply, data.output, data.text, data.response);
  }

  return null;
}

function firstString(...values: unknown[]) {
  for (const value of values) {
    if (typeof value === 'string' && value.trim()) {
      return value.trim();
    }
  }

  return null;
}
