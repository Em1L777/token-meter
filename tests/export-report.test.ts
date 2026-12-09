import { describe, expect, it } from 'vitest';
import { StoredConversation } from '../src/types/conversation';
import { ModelPricing } from '../src/types/pricing';
import {
  buildExportReportCsv,
  buildExportReportJson,
  escapeCsvField,
  formatReportFilename,
  serializeExportReportJson,
} from '../src/utils/export-report';

const TEST_MODELS: ModelPricing[] = [
  {
    id: 'gemini-2.5-flash',
    provider: 'Gemini',
    modelName: 'Gemini 2.5 Flash',
    inputPricePer1MUsd: 0.15,
    outputPricePer1MUsd: 0.6,
    usdToEurRate: 0.92,
    lastUpdated: '2026-12-01',
    isConfigured: true,
  },
];

const FIXED_NOW = Date.UTC(2026, 11, 2, 10, 0, 0); // 2026-12-02T10:00:00.000Z

function makeSampleConversations(): StoredConversation[] {
  return [
    {
      conversationId: 'gemini:chat-1',
      provider: 'Gemini',
      title: 'Hello, "World"\nLine 2 & Привет',
      selectedModelId: 'gemini-2.5-flash',
      messages: [
        {
          id: 'm1',
          role: 'user',
          tokenCount: 100,
          estimatedCostEur: 0.092,
          timestamp: FIXED_NOW - 60_000,
        },
        {
          id: 'm2',
          role: 'assistant',
          tokenCount: 250,
          estimatedCostEur: 0.276,
          timestamp: FIXED_NOW - 30_000,
        },
      ],
      inputTokens: 100,
      outputTokens: 250,
      totalTokens: 350,
      userMessages: 1,
      aiResponses: 1,
      inputCostEur: 0.092,
      outputCostEur: 0.276,
      totalCostEur: 0.368,
      createdAt: FIXED_NOW - 60_000,
      updatedAt: FIXED_NOW,
    },
  ];
}

describe('export-report', () => {
  describe('JSON export', () => {
    it('builds expected JSON structure and totals converted to USD', () => {
      const conversations = makeSampleConversations();
      const report = buildExportReportJson(conversations, TEST_MODELS, FIXED_NOW);

      expect(report.exportedAt).toBe('2026-12-02T10:00:00.000Z');
      expect(report.provider).toBe('Gemini');
      expect(report.summary).toEqual({
        totalConversations: 1,
        totalMessages: 2,
        totalInputTokens: 100,
        totalOutputTokens: 250,
        totalGeneratedImages: 0,
        totalEstimatedCostUsd: 0.4,
      });

      expect(report.conversations).toHaveLength(1);
      expect(report.conversations[0]).toEqual({
        conversationId: 'gemini:chat-1',
        title: 'Hello, "World"\nLine 2 & Привет',
        model: 'gemini-2.5-flash',
        updatedAt: '2026-12-02T10:00:00.000Z',
        messages: [
          {
            messageId: 'm1',
            role: 'user',
            inputTokens: 100,
            outputTokens: 0,
            generatedImages: 0,
            estimatedCostUsd: 0.1,
          },
          {
            messageId: 'm2',
            role: 'assistant',
            inputTokens: 0,
            outputTokens: 250,
            generatedImages: 0,
            estimatedCostUsd: 0.3,
          },
        ],
      });

      const serialized = serializeExportReportJson(conversations, TEST_MODELS, FIXED_NOW);
      expect(() => JSON.parse(serialized)).not.toThrow();
    });
  });

  describe('CSV export', () => {
    it('prepends UTF-8 BOM and uses exact required header order', () => {
      const csv = buildExportReportCsv(makeSampleConversations(), TEST_MODELS, FIXED_NOW);
      expect(csv.startsWith('\uFEFF')).toBe(true);

      const withoutBom = csv.slice(1);
      const firstLine = withoutBom.split('\r\n')[0];
      expect(firstLine).toBe(
        'conversationId,conversationTitle,model,messageIndex,messageId,role,tokens,generatedImages,estimatedCostUsd,updatedAt'
      );
    });

    it('escapes commas, quotes, and newlines per RFC 4180', () => {
      expect(escapeCsvField('plain')).toBe('plain');
      expect(escapeCsvField('a,b')).toBe('"a,b"');
      expect(escapeCsvField('say "hi"')).toBe('"say ""hi"""');
      expect(escapeCsvField('line1\nline2')).toBe('"line1\nline2"');

      const csv = buildExportReportCsv(makeSampleConversations(), TEST_MODELS, FIXED_NOW);
      expect(csv).toContain('"Hello, ""World""\nLine 2 & Привет"');
    });

    it('emits per-message rows and falls back to summary row for legacy conversations', () => {
      const legacyConv: StoredConversation = {
        conversationId: 'gemini:legacy-1',
        provider: 'Gemini',
        title: 'Legacy Chat',
        selectedModelId: 'gemini-2.5-flash',
        messages: [],
        inputTokens: 400,
        outputTokens: 600,
        totalTokens: 1000,
        userMessages: 2,
        aiResponses: 2,
        inputCostEur: 0.184,
        outputCostEur: 0.276,
        totalCostEur: 0.46,
        createdAt: FIXED_NOW - 1000,
        updatedAt: FIXED_NOW,
      };

      const csv = buildExportReportCsv([legacyConv], TEST_MODELS, FIXED_NOW);
      const lines = csv.slice(1).split('\r\n');
      expect(lines).toHaveLength(2);
      expect(lines[1]).toBe(
        'gemini:legacy-1,Legacy Chat,gemini-2.5-flash,0,gemini:legacy-1:summary,summary,1000,0,0.5,2026-12-02T10:00:00.000Z'
      );
    });
  });

  describe('formatReportFilename', () => {
    it('formats timestamped JSON and CSV filenames', () => {
      const localNoon = new Date(2026, 11, 2, 12, 0, 0).getTime();
      expect(formatReportFilename('json', localNoon)).toBe(
        'gemini-usage-report-2026-12-02.json'
      );
      expect(formatReportFilename('csv', localNoon)).toBe(
        'gemini-usage-report-2026-12-02.csv'
      );
    });
  });
});
