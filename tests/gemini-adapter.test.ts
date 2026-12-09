// @vitest-environment happy-dom
import { describe, expect, it } from 'vitest';
import { GeminiAdapter } from '../src/adapters/gemini-adapter';

function createDoc(html: string): Document {
  return new DOMParser().parseFromString(html, 'text/html');
}

describe('Stage 6: GeminiAdapter', () => {
  const adapter = new GeminiAdapter();

  it('определяет домен gemini.google.com и извлекает conversationId из URL', () => {
    expect(adapter.canHandle('gemini.google.com')).toBe(true);
    expect(adapter.canHandle('chatgpt.com')).toBe(false);

    const standardUrl = new URL('https://gemini.google.com/app/a1b2c3d4e5f6');
    expect(adapter.getConversationId(standardUrl)).toBe('gemini:a1b2c3d4e5f6');

    const multiAccountUrl = new URL('https://gemini.google.com/u/1/app/xyz987');
    expect(adapter.getConversationId(multiAccountUrl)).toBe('gemini:xyz987');

    const newChatUrl = new URL('https://gemini.google.com/app');
    expect(adapter.getConversationId(newChatUrl)).toBe('gemini:new-chat');
  });

  it('парсит сообщения user-query и model-response, вырезая cdk-visually-hidden и кнопки кода', () => {
    const doc = createDoc(`
      <html>
        <head><title>Оптимизация SQL - Google Gemini</title></head>
        <body>
          <main>
            <user-query id="turn-u-1">
              <span class="cdk-visually-hidden">Вы сказали</span>
              <div class="query-text">Как ускорить запрос в PostgreSQL?</div>
              <uploader-file-preview>schema.sql</uploader-file-preview>
            </user-query>
            <model-response id="turn-a-1">
              <span class="cdk-visually-hidden">Ответ Gemini</span>
              <message-content>
                <p>Добавьте индекс по часто фильтруемому полю:</p>
                <div class="code-block">
                  <div class="code-block-decoration"><span>SQL</span><button>Копировать код</button></div>
                  <pre><code>CREATE INDEX idx_users_email ON users(email);</code></pre>
                </div>
              </message-content>
            </model-response>
          </main>
        </body>
      </html>
    `);

    const snapshot = adapter.parseConversation(
      doc,
      new URL('https://gemini.google.com/app/a1b2c3d4e5f6')
    );

    expect(snapshot.provider).toBe('Gemini');
    expect(snapshot.title).toBe('Оптимизация SQL');
    expect(snapshot.domHealth).toBe('ok');
    expect(snapshot.isGenerating).toBe(false);
    expect(snapshot.messages).toHaveLength(2);

    expect(snapshot.messages[0]).toEqual({
      id: 'turn-u-1',
      role: 'user',
      text: 'Как ускорить запрос в PostgreSQL?',
      attachmentCount: 1,
    });
    expect(snapshot.messages[0].text).not.toContain('Вы сказали');

    expect(snapshot.messages[1].id).toBe('turn-a-1');
    expect(snapshot.messages[1].role).toBe('assistant');
    expect(snapshot.messages[1].text).toContain('CREATE INDEX idx_users_email ON users(email);');
    expect(snapshot.messages[1].text).not.toContain('Ответ Gemini');
    expect(snapshot.messages[1].text).not.toContain('Копировать код');
  });

  it('определяет активную генерацию ответа по кнопке Stop', () => {
    const doc = createDoc(`
      <main>
        <model-response aria-busy="true">Генерирую...</model-response>
        <button aria-label="Stop response">Stop</button>
      </main>
    `);

    expect(adapter.isGenerating(doc)).toBe(true);
  });

  it('сигнализирует domHealth="degraded", если открыт чат /app/<id>, но сообщения не распознаны', () => {
    const filler = 'Текст интерфейса страницы '.repeat(20);
    const doc = createDoc(`<main><div>${filler}</div></main>`);

    const snapshot = adapter.parseConversation(
      doc,
      new URL('https://gemini.google.com/app/missing-dom-123')
    );

    expect(snapshot.messages).toHaveLength(0);
    expect(snapshot.domHealth).toBe('degraded');
  });

  it('парсит ответ ассистента только со сгенерированным изображением (без текста)', () => {
    const doc = createDoc(`
      <main>
        <user-query>
          <div class="query-text">Generate a futuristic city</div>
        </user-query>
        <model-response>
          <generated-image>
            <single-image>
              <img src="https://lh3.googleusercontent.com/gg/generated-city" alt="Generated city" />
            </single-image>
          </generated-image>
        </model-response>
      </main>
    `);

    const snapshot = adapter.parseConversation(
      doc,
      new URL('https://gemini.google.com/app/img-only-123')
    );

    expect(snapshot.domHealth).toBe('ok');
    expect(snapshot.messages).toHaveLength(2);
    expect(snapshot.messages[1]).toEqual({
      id: 'gemini-msg-1-assistant-img-1',
      role: 'assistant',
      text: '',
      attachmentCount: 0,
      generatedImageCount: 1,
    });
  });

  it('учитывает текст и сгенерированные изображения, игнорируя иконки, аватары и SVG', () => {
    const doc = createDoc(`
      <main>
        <model-response id="turn-a-mixed">
          <img class="avatar" src="https://lh3.googleusercontent.com/avatar.png" width="32" height="32" alt="Gemini avatar" />
          <svg aria-hidden="true" width="24" height="24"></svg>
          <message-content>
            <p>Here are two concepts:</p>
          </message-content>
          <div data-test-id="generated-image-1">
            <img src="blob:https://gemini.google.com/img-1" width="1024" height="1024" />
          </div>
          <div class="response-container-content">
            <img src="https://lh3.googleusercontent.com/gg/img-2" />
          </div>
          <div class="action-buttons">
            <button><img src="https://gstatic.com/icon.png" width="20" height="20" alt="Download icon" /></button>
            <img src="https://gstatic.com/sparkle.svg" aria-hidden="true" />
          </div>
        </model-response>
      </main>
    `);

    const snapshot = adapter.parseConversation(
      doc,
      new URL('https://gemini.google.com/app/mixed-img-456')
    );

    expect(snapshot.messages).toHaveLength(1);
    expect(snapshot.messages[0]).toEqual({
      id: 'turn-a-mixed',
      role: 'assistant',
      text: 'Here are two concepts:',
      attachmentCount: 0,
      generatedImageCount: 2,
    });
  });
});