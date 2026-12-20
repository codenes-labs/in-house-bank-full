import type { PDFFont } from 'pdf-lib';

const supportedByFont = new WeakMap<PDFFont, Set<number>>();

function supportedCodePoints(font: PDFFont): Set<number> {
  let supported = supportedByFont.get(font);
  if (!supported) {
    supported = new Set(font.getCharacterSet());
    supportedByFont.set(font, supported);
  }
  return supported;
}

/**
 * As fontes padrão do PDF (WinAnsi) falham ao medir ou desenhar emoji e alfabetos não latinos.
 * Troca cada trecho não suportado por um único "?" e quebras de linha por espaço, para o PDF sempre sair.
 */
export function pdfSafeText(text: string, font: PDFFont): string {
  const supported = supportedCodePoints(font);
  let out = '';
  for (const char of text.normalize('NFC')) {
    const code = char.codePointAt(0) ?? 0;
    if (/\s/.test(char)) {
      out += ' ';
    } else if (code >= 0x20 && supported.has(code)) {
      out += char;
    } else {
      out += '?';
    }
  }
  return out.replace(/\?{2,}/g, '?').replace(/ {2,}/g, ' ');
}
