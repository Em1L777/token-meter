import { describe, expect, it } from 'vitest';
import {
  TOKENS_PER_ATTACHMENT,
  countMessageTokens,
  countTextTokens,
  estimateAttachmentTokens,
  normalizeMessageText,
} from '../src/services/tokenizer/token-counter';

describe('Stage 3: TokenCounterService', () => {
  it('возвращает 0 токенов для пустых и пробельных строк', () => {
    expect(countTextTokens('').tokens).toBe(0);
    expect(countTextTokens('   \n\t  ').tokens).toBe(0);
  });

  it('нормализует множественные пробелы из DOM, но сохраняет переносы строк', () => {
    const dirty = '  Привет,    мир!  \n\n\n  Как   дела?  ';
    expect(normalizeMessageText(dirty)).toBe('Привет, мир! \n\n Как дела?');
  });

  it('корректно считает токены для английского, русского и испанского языков', () => {
    const en = countTextTokens('Hello, how can I help you with your TypeScript project today?');
    const ru = countTextTokens('Привет! Помоги, пожалуйста, разобраться с архитектурой расширения.');
    const es = countTextTokens('¡Hola! ¿Cómo estás? Necesito calcular los tokens de esta conversación.');

    expect(en.tokens).toBeGreaterThan(5);
    expect(ru.tokens).toBeGreaterThan(5);
    expect(es.tokens).toBeGreaterThan(5);
    expect(en.isFallbackUsed).toBe(false);
    expect(ru.isFallbackUsed).toBe(false);
    expect(es.isFallbackUsed).toBe(false);
  });

  it('обрабатывает смешанные языки, числа, код и спецсимволы', () => {
    const mixed = `
      Перевод: "Cost = €0.0842" -> cálculo en español (100% válido).
      const sum = (a: number, b: number): number => a + b; // #tag @user $1,000.50
    `;
    const result = countTextTokens(mixed);

    expect(result.tokens).toBeGreaterThan(20);
    expect(result.isFallbackUsed).toBe(false);
  });

  it('оценивает вложения и суммирует их с текстовыми токенами', () => {
    expect(estimateAttachmentTokens(0)).toBe(0);
    expect(estimateAttachmentTokens(-2)).toBe(0);
    expect(estimateAttachmentTokens(2)).toBe(2 * TOKENS_PER_ATTACHMENT);

    const msgResult = countMessageTokens({
      text: 'Проанализируй два прикреплённых файла.',
      attachmentCount: 2,
    });

    expect(msgResult.textTokens).toBeGreaterThan(0);
    expect(msgResult.attachmentTokens).toBe(2 * TOKENS_PER_ATTACHMENT);
    expect(msgResult.totalTokens).toBe(
      msgResult.textTokens + msgResult.attachmentTokens
    );
  });
});