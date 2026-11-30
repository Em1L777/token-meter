import { SiteAdapter } from '../adapters/types';
import { ConversationSnapshot } from '../types/message';

export interface ObserverOptions {
  adapter: SiteAdapter;
  debounceMs?: number;
  onSnapshotReady: (snapshot: ConversationSnapshot) => void;
}

export class ConversationObserver {
  private adapter: SiteAdapter;
  private debounceMs: number;
  private onSnapshotReady: (snapshot: ConversationSnapshot) => void;

  private mutationObserver: MutationObserver | null = null;
  private debounceTimer: number | null = null;
  private urlCheckTimer: number | null = null;
  private lastUrl: string = '';

  constructor(options: ObserverOptions) {
    this.adapter = options.adapter;
    this.debounceMs = options.debounceMs ?? 550;
    this.onSnapshotReady = options.onSnapshotReady;
  }

  public start(): void {
    this.lastUrl = window.location.href;
    this.scheduleEvaluation(100);

    this.mutationObserver = new MutationObserver((mutations) => {
      // Игнорируем изменения внутри Shadow DOM виджета
      const isRelevant = mutations.some((m) => {
        const targetEl =
          m.target instanceof Element ? m.target : m.target.parentElement;
        return !targetEl?.closest('#tokenmeter-shadow-host');
      });

      if (isRelevant) {
        this.scheduleEvaluation(this.debounceMs);
      }
    });

    this.mutationObserver.observe(document.body, {
      childList: true,
      subtree: true,
      characterData: true,
    });

    // Отслеживаем SPA-переходы между чатами (/c/id1 -> /c/id2)
    this.urlCheckTimer = window.setInterval(() => {
      if (window.location.href !== this.lastUrl) {
        this.lastUrl = window.location.href;
        this.scheduleEvaluation(300);
      }
    }, 500);
  }

  public forceEvaluate(): void {
    this.evaluateNow();
  }

  public stop(): void {
    if (this.debounceTimer !== null) {
      window.clearTimeout(this.debounceTimer);
      this.debounceTimer = null;
    }
    if (this.urlCheckTimer !== null) {
      window.clearInterval(this.urlCheckTimer);
      this.urlCheckTimer = null;
    }
    if (this.mutationObserver) {
      this.mutationObserver.disconnect();
      this.mutationObserver = null;
    }
  }

  private scheduleEvaluation(delayMs: number): void {
    if (this.debounceTimer !== null) {
      window.clearTimeout(this.debounceTimer);
    }

    this.debounceTimer = window.setTimeout(() => {
      // Если модель всё ещё печатает ответ — откладываем расчёт до завершения стриминга
      if (this.adapter.isGenerating(document)) {
        this.scheduleEvaluation(this.debounceMs);
        return;
      }

      this.evaluateNow();
    }, delayMs);
  }

  private evaluateNow(): void {
    const currentUrl = new URL(window.location.href);
    const snapshot = this.adapter.parseConversation(document, currentUrl);
    this.onSnapshotReady(snapshot);
  }
}