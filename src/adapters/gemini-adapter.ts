import { SiteAdapter } from './types';
import {
  ConversationSnapshot,
  DomHealthStatus,
  MessageRole,
  ParsedMessage,
} from '../types/message';

const GEMINI_SELECTORS = {
  /** Основные кастомные теги сообщений в Angular-разметке Gemini */
  messageElements: 'user-query, model-response',
  /** Контейнеры с полезным текстом внутри сообщения */
  userContent: '.query-text, .user-query-bubble-with-background, [data-test-id="user-query"]',
  assistantContent: 'message-content, .markdown, .model-response-text',
  /** Служебные элементы Angular Material и UI, которые не относятся к тексту */
  noiseNodes: [
    '.cdk-visually-hidden',
    '.sr-only',
    '[aria-hidden="true"]',
    'button',
    'mat-icon',
    'svg',
    '.code-block-decoration',
    '.response-footer',
    '.action-buttons',
  ].join(', '),
  /** Вложения пользователя (загруженные изображения и карточки файлов) */
  attachments: [
    'uploader-file-preview',
    '[data-test-id="uploaded-file"]',
    'img.preview-image',
    '.file-preview-container',
  ].join(', '),
  /** Индикаторы активной генерации ответа */
  generatingIndicators: [
    'button[aria-label*="Stop"]',
    'button[aria-label*="Остановить"]',
    'mat-icon[fonticon="stop"]',
    'model-response[aria-busy="true"]',
    '.loading-indicator',
  ].join(', '),
  mainArea: 'main',
};

export class GeminiAdapter implements SiteAdapter {
  public readonly provider = 'Gemini' as const;

  public canHandle(hostname: string): boolean {
    return (
      hostname === 'gemini.google.com' ||
      hostname.endsWith('.gemini.google.com')
    );
  }

  public getConversationId(url: URL): string {
    // Поддерживаем как /app/<id>, так и /u/0/app/<id>
    const match = url.pathname.match(/\/app\/([a-zA-Z0-9_-]+)/);
    if (match?.[1]) {
      return `gemini:${match[1]}`;
    }
    return 'gemini:new-chat';
  }

  public isGenerating(root: ParentNode): boolean {
    return Boolean(root.querySelector(GEMINI_SELECTORS.generatingIndicators));
  }

  public parseConversation(root: ParentNode, url: URL): ConversationSnapshot {
    const conversationId = this.getConversationId(url);
    const isGenerating = this.isGenerating(root);
    const title = this.extractTitle(root);

    const nodes = Array.from(
      root.querySelectorAll(GEMINI_SELECTORS.messageElements)
    );

    const messages: ParsedMessage[] = [];
    const seenIds = new Set<string>();

    nodes.forEach((node, index) => {
      const tagName = node.tagName.toLowerCase();
      const role: MessageRole | null =
        tagName === 'user-query'
          ? 'user'
          : tagName === 'model-response'
            ? 'assistant'
            : null;

      if (!role) return;

      const rawId =
        node.getAttribute('id') ||
        node.getAttribute('data-turn-id') ||
        node.closest('[data-test-id^="conversation-turn"]')?.getAttribute('id') ||
        `gemini-msg-${index}-${role}`;

      if (seenIds.has(rawId)) return;
      seenIds.add(rawId);

      const text = this.extractCleanText(node, role);
      const attachmentCount =
        role === 'user'
          ? node.querySelectorAll(GEMINI_SELECTORS.attachments).length
          : 0;

      if (!text && attachmentCount === 0) return;

      messages.push({
        id: rawId,
        role,
        text,
        attachmentCount,
      });
    });

    const domHealth = this.evaluateDomHealth(root, url, messages.length);

    return {
      conversationId,
      provider: this.provider,
      title,
      messages,
      isGenerating,
      domHealth,
    };
  }

  private extractCleanText(container: Element, role: MessageRole): string {
    const contentSelector =
      role === 'user'
        ? GEMINI_SELECTORS.userContent
        : GEMINI_SELECTORS.assistantContent;

    const contentNodes = Array.from(container.querySelectorAll(contentSelector));
    const targets = contentNodes.length > 0 ? contentNodes : [container];

    const parts = targets.map((el) => {
      const clone = el.cloneNode(true) as Element;
      clone
        .querySelectorAll(GEMINI_SELECTORS.noiseNodes)
        .forEach((noise) => noise.remove());
      return clone.textContent || '';
    });

    return parts.join('\n').trim();
  }

  private extractTitle(root: ParentNode): string {
    const activeSidebarTitle = root
      .querySelector('.conversation.selected .conversation-title, [aria-current="page"] .conversation-title')
      ?.textContent?.trim();

    if (activeSidebarTitle) {
      return activeSidebarTitle;
    }

    const rawTitle =
      'title' in root && typeof root.title === 'string'
        ? root.title
        : root.querySelector('title')?.textContent ?? '';

    const cleaned = rawTitle
      .replace(/\s*[-|]\s*(Google\s+)?Gemini\s*$/i, '')
      .trim();

    return cleaned && cleaned !== 'Gemini' && cleaned !== 'Google Gemini'
      ? cleaned
      : 'Новый диалог Gemini';
  }

  private evaluateDomHealth(
    root: ParentNode,
    url: URL,
    parsedCount: number
  ): DomHealthStatus {
    if (parsedCount > 0) {
      return 'ok';
    }

    const isExistingChatUrl = /\/app\/[a-zA-Z0-9_-]+/.test(url.pathname);
    if (!isExistingChatUrl) {
      return 'ok';
    }

    const mainEl = root.querySelector(GEMINI_SELECTORS.mainArea);
    const hasSubstantialContent = (mainEl?.textContent?.trim().length ?? 0) > 200;

    return hasSubstantialContent ? 'degraded' : 'ok';
  }
}