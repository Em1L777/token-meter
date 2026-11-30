// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { ChatGPTAdapter } from '../src/adapters/chatgpt-adapter';

function createDoc(html: string): Document {
  return new DOMParser().parseFromString(html, 'text/html');
}

describe('Stage 5: ChatGPTAdapter', () => {
  const adapter = new ChatGPTAdapter();

  it('определяет домен chatgpt.com и извлекает conversationId из URL', () => {
    expect(adapter.canHandle('chatgpt.com')).toBe(true);
    expect(adapter.canHandle('gemini.google.com')).toBe(false);

    const chatUrl = new URL('https://chatgpt.com/c/674a1b2c-9999-4000-8000-123456789abc');
    expect(adapter.getConversationId(chatUrl)).toBe(
      'chatgpt:674a1b2c-9999-4000-8000-123456789abc'
    );

    const rootUrl = new URL('https://chatgpt.com/');
    expect(adapter.getConversationId(rootUrl)).toBe('chatgpt:new-chat');
  });

  it('парсит современную разметку ChatGPT без дублирования sr-only и кнопок', () => {
    const doc = createDoc(`
      <html>
        <head><title>ChatGPT</title></head>
        <body>
          <main>
            <div data-app-shell-page-header="true">
              <div class="text-conversation-title">Определить модель</div>
            </div>
            <div data-talvt-turn-state="complete">
              <div>
                <h4 class="sr-only" data-conversation-role="user">Вы сказали:</h4>
                <div data-chatgpt-search-unit-key="turn-1:0:user" data-chatgpt-search-message-ids="msg-u-1">
                  <div data-user-message-bubble="true">
                    <div class="whitespace-pre-wrap">Напиши функцию сложения</div>
                  </div>
                  <img alt="Uploaded image" src="blob:123" />
                </div>
              </div>
              <div>
                <div data-chatgpt-search-unit-key="turn-1:1:assistant" data-chatgpt-search-message-ids="msg-a-1">
                  <h4 class="sr-only" data-conversation-role="assistant">ChatGPT сказал:</h4>
                  <div data-response-body="msg-a-1">
                    <div data-markdown-text-style="assistant-message">
                      <p>Вот пример функции:</p>
                      <pre>
                        <div><div><span>typescript</span><button>Copy code</button></div></div>
                        <code>const add = (a: number, b: number) => a + b;</code>
                      </pre>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </main>
        </body>
      </html>
    `);

    const snapshot = adapter.parseConversation(
      doc,
      new URL('https://chatgpt.com/c/abc-123')
    );

    expect(snapshot.title).toBe('Определить модель');
    expect(snapshot.isGenerating).toBe(false);
    expect(snapshot.domHealth).toBe('ok');
    expect(snapshot.messages).toHaveLength(2);

    expect(snapshot.messages[0]).toEqual({
      id: 'msg-u-1',
      role: 'user',
      text: 'Напиши функцию сложения',
      attachmentCount: 1,
    });
    expect(snapshot.messages[0].text).not.toContain('Вы сказали');

    expect(snapshot.messages[1].id).toBe('msg-a-1');
    expect(snapshot.messages[1].role).toBe('assistant');
    expect(snapshot.messages[1].text).toContain('const add = (a: number, b: number) => a + b;');
    expect(snapshot.messages[1].text).not.toContain('ChatGPT сказал');
    expect(snapshot.messages[1].text).not.toContain('Copy code');
  });

  it('определяет активную генерацию ответа', () => {
    const doc = createDoc(`
      <main>
        <div data-talvt-turn-state="streaming">Генерирую ответ...</div>
        <button data-testid="stop-button">Stop generating</button>
      </main>
    `);

    expect(adapter.isGenerating(doc)).toBe(true);
  });

  it('сигнализирует domHealth="degraded", если открыт чат по ID, но сообщения не найдены', () => {
    const longFallbackText = 'Контент страницы интерфейса '.repeat(20);
    const doc = createDoc(`<main><div>${longFallbackText}</div></main>`);

    const snapshot = adapter.parseConversation(
      doc,
      new URL('https://chatgpt.com/c/existing-chat-999')
    );

    expect(snapshot.messages).toHaveLength(0);
    expect(snapshot.domHealth).toBe('degraded');
  });
});