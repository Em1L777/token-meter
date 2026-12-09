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
  /** Containers that hold AI-generated images in assistant responses */
  generatedImageContainers: [
    'generated-image',
    '[data-test-id*="generated-image"]',
    'single-image',
    'response-container-content',
    '.response-container-content',
    '.generated-image-container',
    '[data-test-id="image-container"]',
  ].join(', '),
  /** Explicit generated-image wrapper elements */
  generatedImageDirectContainers: 'generated-image, [data-test-id*="generated-image"]',
  /** Ancestors whose descendant images are UI chrome rather than generated media */
  imageExcludedAncestors: [
    'button',
    '.action-buttons',
    '.response-footer',
    '[role="toolbar"]',
    'mat-icon',
    'svg',
    '.avatar',
    '[data-test-id*="avatar"]',
    '[data-test-id*="icon"]',
    '.cdk-visually-hidden',
    '.sr-only',
    '[aria-hidden="true"]',
    'user-query',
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

      const text = this.extractCleanText(node, role);
      const attachmentCount =
        role === 'user'
          ? node.querySelectorAll(GEMINI_SELECTORS.attachments).length
          : 0;
      const generatedImageCount =
        role === 'assistant' ? this.countGeneratedImages(node) : 0;

      if (!text && attachmentCount === 0 && generatedImageCount === 0) return;

      const fallbackSuffix =
        !text && generatedImageCount > 0 ? `-img-${generatedImageCount}` : '';
      const rawId =
        node.getAttribute('id') ||
        node.getAttribute('data-turn-id') ||
        node.closest('[data-test-id^="conversation-turn"]')?.getAttribute('id') ||
        `gemini-msg-${index}-${role}${fallbackSuffix}`;

      if (seenIds.has(rawId)) return;
      seenIds.add(rawId);

      messages.push({
        id: rawId,
        role,
        text,
        attachmentCount,
        ...(role === 'assistant' ? { generatedImageCount } : {}),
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

  private countGeneratedImages(container: Element): number {
    let count = 0;
    const containersWithImages = new Set<Element>();

    const imgs = Array.from(container.querySelectorAll('img'));
    for (const img of imgs) {
      if (this.isExcludedImage(img)) continue;

      const inMediaContainer = Boolean(
        img.closest(GEMINI_SELECTORS.generatedImageContainers)
      );
      const src = (img.getAttribute('src') ?? '').trim();
      const hasGeneratedMediaSrc =
        src.startsWith('blob:') ||
        src.startsWith('data:image/') ||
        src.includes('lh3.googleusercontent.com') ||
        src.includes('gstatic.com');

      if (!inMediaContainer && !hasGeneratedMediaSrc) continue;

      count += 1;
      const directContainer = img.closest(
        GEMINI_SELECTORS.generatedImageDirectContainers
      );
      if (directContainer) {
        containersWithImages.add(directContainer);
      }
    }

    // Fallback for generated-image containers that do not render an <img> child
    const directContainers = Array.from(
      container.querySelectorAll(GEMINI_SELECTORS.generatedImageDirectContainers)
    );
    for (const el of directContainers) {
      if (containersWithImages.has(el)) continue;
      if (el.getAttribute('aria-hidden') === 'true') continue;
      if (el.closest(GEMINI_SELECTORS.imageExcludedAncestors)) continue;
      if (el.querySelectorAll('img').length > 0) continue;
      count += 1;
    }

    return count;
  }

  private isExcludedImage(img: Element): boolean {
    if (img.getAttribute('aria-hidden') === 'true') return true;
    if (img.closest(GEMINI_SELECTORS.imageExcludedAncestors)) return true;

    const className = img.getAttribute('class') ?? '';
    const alt = img.getAttribute('alt') ?? '';
    if (/\b(avatar|icon|logo|badge|emoji|sparkle|profile)\b/i.test(`${className} ${alt}`)) {
      return true;
    }

    const src = (img.getAttribute('src') ?? '').trim();
    const srcWithoutQuery = src.split('?')[0].toLowerCase();
    if (
      srcWithoutQuery.endsWith('.svg') ||
      /(\b|_)(avatar|icon|logo|sparkle|favicon)(\b|_)/i.test(src)
    ) {
      return true;
    }

    const htmlImg = img as HTMLImageElement;
    const widthCandidates = [
      this.parseDimensionPx(img.getAttribute('width')),
      this.parseDimensionPx(htmlImg.style?.width),
      htmlImg.naturalWidth > 0 ? htmlImg.naturalWidth : null,
      htmlImg.clientWidth > 0 ? htmlImg.clientWidth : null,
    ];
    const heightCandidates = [
      this.parseDimensionPx(img.getAttribute('height')),
      this.parseDimensionPx(htmlImg.style?.height),
      htmlImg.naturalHeight > 0 ? htmlImg.naturalHeight : null,
      htmlImg.clientHeight > 0 ? htmlImg.clientHeight : null,
    ];

    if (
      widthCandidates.some((w) => w !== null && w > 0 && w < 64) ||
      heightCandidates.some((h) => h !== null && h > 0 && h < 64)
    ) {
      return true;
    }

    return false;
  }

  private parseDimensionPx(raw: string | null | undefined): number | null {
    if (!raw) return null;
    const trimmed = raw.trim().toLowerCase();
    if (!trimmed) return null;
    if (/^\d+(\.\d+)?(px)?$/.test(trimmed)) {
      const parsed = Number.parseFloat(trimmed);
      return Number.isFinite(parsed) ? parsed : null;
    }
    return null;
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