/** Percentual em pontos-base inteiros: 10000 = 100%. Evita erro de ponto flutuante na soma. */
export const FULL_PERCENT_BP = 10_000;

export function formatPercentBp(percentBp: number): string {
  const value = percentBp / 100;
  const text = Number.isInteger(value) ? String(value) : value.toFixed(2).replace(/0+$/, '');
  return `${text.replace('.', ',')}%`;
}

/** Aceita "50", "33,33", "12.5" e "100%". Devolve `null` se inválido (máx. 2 casas, 0 a 100). */
export function parsePercentBp(raw: string): number | null {
  const text = raw.trim().replace(/%$/, '').replace(',', '.');
  if (!/^\d{1,3}(\.\d{1,2})?$/.test(text)) {
    return null;
  }
  const percentBp = Math.round(Number(text) * 100);
  return percentBp > FULL_PERCENT_BP ? null : percentBp;
}
