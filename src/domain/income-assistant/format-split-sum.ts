export interface SplitSumMessage {
  tone: 'ok' | 'missing' | 'over';
  text: string;
}

function pt(value: number): string {
  return String(value).replace('.', ',');
}

export function formatSplitSumMessage(totalPercent: number): SplitSumMessage {
  const diff = Math.round((100 - totalPercent) * 100) / 100;
  if (diff === 0) {
    return { tone: 'ok', text: 'Soma: 100%. Tudo certo.' };
  }
  if (diff > 0) {
    return { tone: 'missing', text: `Soma: ${pt(totalPercent)}%. Faltam ${pt(diff)}% para fechar 100%.` };
  }
  return { tone: 'over', text: `Soma: ${pt(totalPercent)}%. Reduza ${pt(Math.abs(diff))}% para fechar 100%.` };
}
