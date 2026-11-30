import { encode } from 'gpt-tokenizer';

/**
 * Приблизительная оценка токенов на одно вложение (изображение или файл),
 * так как точный размер мультимодальных данных в веб-интерфейсе недоступен.
 */
export const TOKENS_PER_ATTACHMENT = 750;

/**
 * Резервный коэффициент (символов на токен), если BPE-кодировщик столкнётся с ошибкой.
 */
const FALLBACK_CHARS_PER_TOKEN = 3.5;

export interface TokenCountInput {
  text: string;
  attachmentCount?: number;
}

export interface TokenCountResult {
  textTokens: number;
  attachmentTokens: number;
  totalTokens: number;
  isFallbackUsed: boolean;
}

/**
 * Нормализует лишние пробелы и переносы строк, возникающие при парсинге DOM,
 * сохраняя структуру абзацев и блоков кода.
 */
export function normalizeMessageText(rawText: string): string {
  if (!rawText) return '';
  return rawText
    .replace(/\r\n/g, '\n')
    .replace(/[ \t]+/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

/**
 * Подсчитывает количество токенов для произвольного текста.
 */
export function countTextTokens(rawText: string): {
  tokens: number;
  isFallbackUsed: boolean;
} {
  const normalized = normalizeMessageText(rawText);
  if (!normalized) {
    return { tokens: 0, isFallbackUsed: false };
  }

  try {
    const encoded = encode(normalized);
    return {
      tokens: encoded.length,
      isFallbackUsed: false,
    };
  } catch {
    return {
      tokens: Math.ceil(normalized.length / FALLBACK_CHARS_PER_TOKEN),
      isFallbackUsed: true,
    };
  }
}

/**
 * Оценивает количество токенов для прикреплённых файлов или изображений.
 */
export function estimateAttachmentTokens(attachmentCount: number = 0): number {
  if (!Number.isFinite(attachmentCount) || attachmentCount <= 0) {
    return 0;
  }
  return Math.floor(attachmentCount) * TOKENS_PER_ATTACHMENT;
}

/**
 * Комплексный подсчёт токенов для одного сообщения (текст + вложения).
 */
export function countMessageTokens(input: TokenCountInput): TokenCountResult {
  const { tokens: textTokens, isFallbackUsed } = countTextTokens(input.text);
  const attachmentTokens = estimateAttachmentTokens(input.attachmentCount);

  return {
    textTokens,
    attachmentTokens,
    totalTokens: textTokens + attachmentTokens,
    isFallbackUsed,
  };
}