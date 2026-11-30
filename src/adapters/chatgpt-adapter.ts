import { SiteAdapter } from './types';
import {
  ConversationSnapshot,
  DomHealthStatus,
  MessageRole,
  ParsedMessage,
} from '../types/message';

const CHATGPT_SELECTORS = {
  /** Заголовок с ролью внутри блока сообщения (новая вёрстка ChatGPT) */
  roleHeading: '[data-conversation-role]',
  /** Запасной селектор для старой вёрстки */
  legacyRoleNode: '[data-message-author-role]',
  /** Контейнеры с полезным текстом сообщения */
  userContent: '[data-user-message-bubble="true"] .whitespace-pre-wrap, .whitespace-pre-wrap',
  assistantContent: '[data-markdown-text-style="assistant-message"], .markdown',
  /** Служебные элементы UI, которые не должны попадать в подсчёт */
  noiseNodes: [
    '.sr-only',
    '[aria-hidden="true"]',
    'button',
    'svg',
    '.turn-action-controls',
    '.actionRow-nqqZbm',
    'pre > div > div:first-child',
  ].join(', '),
  /** Вложения пользователя */
  attachments: [
    'img[alt="Uploaded image"]',
    '[data-testid="file-thumbnail"]',
    'a[download]',
  ].join(', '),
  /** Индикаторы активной генерации ответа */
  generatingIndicators: [
    'button[data-testid="stop-button"]',
    'button[aria-label*="Stop"]',
    'button[aria-label*="Остановить"]',
    '[data-talvt-turn-state]:not([data-talvt-turn-state="complete"])',
    '.result-streaming',
  ].join(', '),
  mainArea: 'main',
};

export class ChatGPTAdapter implements SiteAdapter {
  public readonly provider = 'ChatGPT' as const;

  public canHandle(hostname: string): boolean {
    return hostname === 'chatgpt.com' || hostname.endsWith('.chatgpt.com');
  }

  public getConversationId(url: URL): string {
    const match = url.pathname.match(/\/c\/([a-zA-Z0-9-]+)/);
    if (match?.[1]) {
      return `chatgpt:${match[1]}`;
    }
    return 'chatgpt:new-chat';
  }

  public isGenerating(root: ParentNode): boolean {
    return Boolean(root.querySelector(CHATGPT_SELECTORS.generatingIndicators));
  }

  public parseConversation(root: ParentNode, url: URL): ConversationSnapshot {
    const conversationId = this.getConversationId(url);
    const isGenerating = this.isGenerating(root);
    const title = this.extractTitle(root);

    const messages = this.extractMessages(root);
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

  private extractMessages(root: ParentNode): ParsedMessage[] {
    const roleHeadings = Array.from(
      root.querySelectorAll(CHATGPT_SELECTORS.roleHeading)
    );

    if (roleHeadings.length > 0) {
      return this.parseModernLayout(roleHeadings);
    }

    const legacyNodes = Array.from(
      root.querySelectorAll(CHATGPT_SELECTORS.legacyRoleNode)
    );
    return this.parseLegacyLayout(legacyNodes);
  }

private parseModernLayout(roleHeadings: Element[]): ParsedMessage[] {
    const messages: ParsedMessage[] = [];
    const seenIds = new Set<string>();

    roleHeadings.forEach((heading) => {
      const roleAttr = heading.getAttribute('data-conversation-role');
      if (roleAttr !== 'user' && roleAttr !== 'assistant') {
        return;
      }

      const role: MessageRole = roleAttr;
      const block =
        heading.closest('[data-chatgpt-search-unit-key]') ||
        heading.closest('.block-BQZwFn') ||
        heading.parentElement;

      if (!block) return;

      const text = this.extractCleanText(block, role);
      const attachmentCount =
        role === 'user'
          ? block.querySelectorAll(CHATGPT_SELECTORS.attachments).length
          : 0;

      if (!text && attachmentCount === 0) return;

      // data-turn-key присутствует сразу и не меняется при гидратации или редактировании
      const turnKey = heading
        .closest('[data-turn-key]')
        ?.getAttribute('data-turn-key');

      const unitEl = block.hasAttribute('data-chatgpt-search-message-ids')
        ? block
        : block.querySelector('[data-chatgpt-search-message-ids]');

      const contentSignature = `${role}:${text.length}:${text.slice(0, 48)}`;

      const rawId =
        (turnKey ? `${turnKey}:${role}` : null) ||
        unitEl?.getAttribute('data-chatgpt-search-message-ids')?.split(' ')[0] ||
        block.querySelector('[data-response-body]')?.getAttribute('data-response-body') ||
        contentSignature;

      if (seenIds.has(rawId)) return;
      seenIds.add(rawId);

      messages.push({
        id: rawId,
        role,
        text,
        attachmentCount,
      });
    });

    return messages;
  }

  private parseLegacyLayout(nodes: Element[]): ParsedMessage[] {
    const messages: ParsedMessage[] = [];
    const seenIds = new Set<string>();

    nodes.forEach((node, index) => {
      const roleAttr = node.getAttribute('data-message-author-role');
      if (roleAttr !== 'user' && roleAttr !== 'assistant') return;

      const role: MessageRole = roleAttr;
      const rawId =
        node.getAttribute('data-message-id') || `legacy-${index}-${role}`;

      if (seenIds.has(rawId)) return;
      seenIds.add(rawId);

      const text = this.extractCleanText(node, role);
      const attachmentCount =
        role === 'user'
          ? node.querySelectorAll(CHATGPT_SELECTORS.attachments).length
          : 0;

      if (!text && attachmentCount === 0) return;

      messages.push({ id: rawId, role, text, attachmentCount });
    });

    return messages;
  }

  private extractCleanText(container: Element, role: MessageRole): string {
    const contentSelector =
      role === 'user'
        ? CHATGPT_SELECTORS.userContent
        : CHATGPT_SELECTORS.assistantContent;

    const contentNodes = Array.from(container.querySelectorAll(contentSelector));
    const targets = contentNodes.length > 0 ? contentNodes : [container];

    const parts = targets.map((el) => {
      const clone = el.cloneNode(true) as Element;
      clone
        .querySelectorAll(CHATGPT_SELECTORS.noiseNodes)
        .forEach((noise) => noise.remove());
      return clone.textContent || '';
    });

    return parts.join('\n').trim();
  }

  private extractTitle(root: ParentNode): string {
    // Пробуем взять заголовок чата из шапки или document.title
    const headerTitle = root
      .querySelector('[data-app-shell-page-header="true"] .text-conversation-title')
      ?.textContent?.trim();

    if (headerTitle) {
      return headerTitle;
    }

    const rawTitle =
      'title' in root && typeof root.title === 'string'
        ? root.title
        : root.querySelector('title')?.textContent ?? '';

    const cleaned = rawTitle.replace(/\s*[-|]\s*ChatGPT\s*$/i, '').trim();
    return cleaned && cleaned !== 'ChatGPT' ? cleaned : 'Новый диалог ChatGPT';
  }

  private evaluateDomHealth(
    root: ParentNode,
    url: URL,
    parsedCount: number
  ): DomHealthStatus {
    if (parsedCount > 0) {
      return 'ok';
    }

    const isExistingChatUrl = /\/c\/[a-zA-Z0-9-]+/.test(url.pathname);
    if (!isExistingChatUrl) {
      return 'ok';
    }

    const mainEl = root.querySelector(CHATGPT_SELECTORS.mainArea);
    const hasSubstantialContent = (mainEl?.textContent?.trim().length ?? 0) > 200;

    return hasSubstantialContent ? 'degraded' : 'ok';
  }
}