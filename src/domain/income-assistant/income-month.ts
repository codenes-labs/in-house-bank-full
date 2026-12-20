const MONTH_NAMES = [
  'janeiro',
  'fevereiro',
  'março',
  'abril',
  'maio',
  'junho',
  'julho',
  'agosto',
  'setembro',
  'outubro',
  'novembro',
  'dezembro',
] as const;

/** O mês da renda é sempre o mês de hoje (`YYYY-MM-DD` -> `YYYY-MM`). */
export function currentIncomeMonth(today: string): string {
  return today.slice(0, 7);
}

/** `2026-12` -> `dezembro de 2026`. */
export function formatMonthLong(month: string): string {
  const [year, monthText] = month.split('-');
  return `${MONTH_NAMES[Number(monthText) - 1] ?? ''} de ${year}`;
}

/** `Renda de Março de 2026 · aparece na descrição dos aportes.` */
export function incomeMonthSentence(month: string): string {
  const text = formatMonthLong(month);
  return `Renda de ${text.charAt(0).toUpperCase()}${text.slice(1)} · aparece na descrição dos aportes.`;
}
