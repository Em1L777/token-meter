import {
  convertEurToUsd,
  DEFAULT_USD_TO_EUR_RATE,
} from '../services/pricing/currency';
import { StoredConversation } from '../types/conversation';
import { ModelPricing } from '../types/pricing';

export interface ExportReportMessage {
  messageId: string;
  role: string;
  inputTokens: number;
  outputTokens: number;
  generatedImages: number;
  estimatedCostUsd: number;
}

export interface ExportReportConversation {
  conversationId: string;
  title: string;
  model: string;
  updatedAt: string;
  messages: ExportReportMessage[];
}

export interface ExportReportSummary {
  totalConversations: number;
  totalMessages: number;
  totalInputTokens: number;
  totalOutputTokens: number;
  totalGeneratedImages: number;
  totalEstimatedCostUsd: number;
}

export interface ExportReportJson {
  exportedAt: string;
  provider: 'Gemini';
  summary: ExportReportSummary;
  conversations: ExportReportConversation[];
}

const CSV_HEADERS = [
  'conversationId',
  'conversationTitle',
  'model',
  'messageIndex',
  'messageId',
  'role',
  'tokens',
  'generatedImages',
  'estimatedCostUsd',
  'updatedAt',
] as const;

function roundUsd(value: number): number {
  if (!Number.isFinite(value) || value <= 0) return 0;
  return Math.round(value * 1e8) / 1e8;
}

function toIsoTimestamp(ts: number | undefined, fallbackMs: number): string {
  const safeTs = typeof ts === 'number' && Number.isFinite(ts) && ts > 0 ? ts : fallbackMs;
  return new Date(safeTs).toISOString();
}

export function resolveConversationUsdRate(
  selectedModelId: string,
  models: ModelPricing[]
): number {
  const matched = models.find((m) => m.id === selectedModelId);
  if (matched && Number.isFinite(matched.usdToEurRate) && matched.usdToEurRate > 0) {
    return matched.usdToEurRate;
  }
  return DEFAULT_USD_TO_EUR_RATE;
}

export function computeTotalCostUsd(
  conversations: StoredConversation[],
  models: ModelPricing[]
): number {
  let total = 0;
  for (const conv of conversations) {
    if (!conv || conv.provider !== 'Gemini') continue;
    const rate = resolveConversationUsdRate(conv.selectedModelId, models);
    total += convertEurToUsd(conv.totalCostEur, rate);
  }
  return roundUsd(total);
}

/**
 * Escapes a single CSV field according to RFC 4180.
 */
export function escapeCsvField(value: string | number | null | undefined): string {
  const str = value == null ? '' : String(value);
  if (/[",\r\n]/.test(str)) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function buildExportReportJson(
  conversations: StoredConversation[],
  models: ModelPricing[] = [],
  now: number = Date.now()
): ExportReportJson {
  const geminiConversations = conversations.filter(
    (conv) => conv && conv.provider === 'Gemini'
  );

  let totalMessages = 0;
  let totalInputTokens = 0;
  let totalOutputTokens = 0;
  let totalGeneratedImages = 0;
  let totalEstimatedCostUsd = 0;

  const exportedConversations: ExportReportConversation[] = geminiConversations.map(
    (conv) => {
      const rate = resolveConversationUsdRate(conv.selectedModelId, models);
      const convMessages = Array.isArray(conv.messages) ? conv.messages : [];
      const convMsgCount =
        convMessages.length > 0
          ? convMessages.length
          : (conv.userMessages || 0) + (conv.aiResponses || 0);

      const convGeneratedImages =
        typeof conv.totalGeneratedImages === 'number' &&
        Number.isFinite(conv.totalGeneratedImages)
          ? conv.totalGeneratedImages
          : convMessages.reduce((sum, m) => sum + (m.generatedImageCount ?? 0), 0);

      totalMessages += convMsgCount;
      totalInputTokens += conv.inputTokens || 0;
      totalOutputTokens += conv.outputTokens || 0;
      totalGeneratedImages += convGeneratedImages;
      totalEstimatedCostUsd += convertEurToUsd(conv.totalCostEur, rate);

      const messages: ExportReportMessage[] = convMessages.map((msg) => {
        const isUser = msg.role === 'user';
        const tokens = Number.isFinite(msg.tokenCount) ? msg.tokenCount : 0;
        const generatedImages = !isUser ? (msg.generatedImageCount ?? 0) : 0;
        return {
          messageId: msg.id,
          role: msg.role,
          inputTokens: isUser ? tokens : 0,
          outputTokens: isUser ? 0 : tokens,
          generatedImages,
          estimatedCostUsd: roundUsd(convertEurToUsd(msg.estimatedCostEur, rate)),
        };
      });

      return {
        conversationId: conv.conversationId,
        title: conv.title ?? '',
        model: conv.selectedModelId,
        updatedAt: toIsoTimestamp(conv.updatedAt, now),
        messages,
      };
    }
  );

  return {
    exportedAt: new Date(now).toISOString(),
    provider: 'Gemini',
    summary: {
      totalConversations: exportedConversations.length,
      totalMessages,
      totalInputTokens,
      totalOutputTokens,
      totalGeneratedImages,
      totalEstimatedCostUsd: roundUsd(totalEstimatedCostUsd),
    },
    conversations: exportedConversations,
  };
}

export function serializeExportReportJson(
  conversations: StoredConversation[],
  models: ModelPricing[] = [],
  now: number = Date.now()
): string {
  const report = buildExportReportJson(conversations, models, now);
  return JSON.stringify(report, null, 2);
}

export function buildExportReportCsv(
  conversations: StoredConversation[],
  models: ModelPricing[] = [],
  now: number = Date.now()
): string {
  const rows: string[] = [CSV_HEADERS.join(',')];

  for (const conv of conversations) {
    if (!conv || conv.provider !== 'Gemini') continue;

    const rate = resolveConversationUsdRate(conv.selectedModelId, models);
    const updatedAtIso = toIsoTimestamp(conv.updatedAt, now);
    const title = conv.title ?? '';
    const hasMessages = Array.isArray(conv.messages) && conv.messages.length > 0;

    if (hasMessages) {
      conv.messages.forEach((msg, index) => {
        const costUsd = roundUsd(convertEurToUsd(msg.estimatedCostEur, rate));
        const msgUpdatedAt = msg.timestamp
          ? toIsoTimestamp(msg.timestamp, now)
          : updatedAtIso;

        const generatedImages =
          msg.role === 'assistant' ? (msg.generatedImageCount ?? 0) : 0;

        const row = [
          escapeCsvField(conv.conversationId),
          escapeCsvField(title),
          escapeCsvField(conv.selectedModelId),
          escapeCsvField(index),
          escapeCsvField(msg.id),
          escapeCsvField(msg.role),
          escapeCsvField(Number.isFinite(msg.tokenCount) ? msg.tokenCount : 0),
          escapeCsvField(generatedImages),
          escapeCsvField(costUsd),
          escapeCsvField(msgUpdatedAt),
        ].join(',');

        rows.push(row);
      });
    } else {
      // Legacy fallback: emit a summary row so historical data without per-message breakdown is preserved.
      const totalTokens =
        Number.isFinite(conv.totalTokens) && conv.totalTokens > 0
          ? conv.totalTokens
          : (conv.inputTokens || 0) + (conv.outputTokens || 0);
      const totalCostUsd = roundUsd(convertEurToUsd(conv.totalCostEur, rate));
      const totalGeneratedImages = conv.totalGeneratedImages ?? 0;

      const row = [
        escapeCsvField(conv.conversationId),
        escapeCsvField(title),
        escapeCsvField(conv.selectedModelId),
        escapeCsvField(0),
        escapeCsvField(`${conv.conversationId}:summary`),
        escapeCsvField('summary'),
        escapeCsvField(totalTokens),
        escapeCsvField(totalGeneratedImages),
        escapeCsvField(totalCostUsd),
        escapeCsvField(updatedAtIso),
      ].join(',');

      rows.push(row);
    }
  }

  return `\uFEFF${rows.join('\r\n')}`;
}

export function formatReportFilename(
  format: 'json' | 'csv',
  now: number = Date.now()
): string {
  const d = new Date(now);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `gemini-usage-report-${year}-${month}-${day}.${format}`;
}

export function downloadTextFile(
  content: string,
  filename: string,
  mimeType: string
): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = filename;
  anchor.style.display = 'none';
  document.body.appendChild(anchor);
  anchor.click();
  document.body.removeChild(anchor);
  URL.revokeObjectURL(url);
}
