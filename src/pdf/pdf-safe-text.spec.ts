import { PDFDocument, StandardFonts } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { pdfSafeText } from './pdf-safe-text';

async function helvetica() {
  const doc = await PDFDocument.create();
  return doc.embedFont(StandardFonts.Helvetica);
}

describe('pdfSafeText', () => {
  it('mantém acentos e símbolos do português', async () => {
    const font = await helvetica();
    expect(pdfSafeText('Reserva de emergência – ação (50%) …', font)).toBe('Reserva de emergência – ação (50%) …');
  });

  it('troca texto fora do alfabeto latino por ?', async () => {
    const font = await helvetica();
    expect(pdfSafeText('日本語', font)).toBe('?');
    expect(pdfSafeText('Viagem 日本 2026', font)).toBe('Viagem ? 2026');
  });

  it('troca emoji por um único ?', async () => {
    const font = await helvetica();
    expect(pdfSafeText('Meta 🚀🚀 ano', font)).toBe('Meta ? ano');
    expect(pdfSafeText('👨‍👩‍👧', font)).toBe('?');
  });

  it('troca quebras de linha e tabs por espaço', async () => {
    const font = await helvetica();
    expect(pdfSafeText('linha 1\nlinha\t2', font)).toBe('linha 1 linha 2');
  });

  it('o resultado sempre pode ser medido e desenhado pela fonte', async () => {
    const font = await helvetica();
    const text = pdfSafeText('a\u0000b 🚀 日本語 \u202e ñ', font);
    expect(() => font.widthOfTextAtSize(text, 10)).not.toThrow();
  });
});
