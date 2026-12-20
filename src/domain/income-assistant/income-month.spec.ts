import { describe, expect, it } from 'vitest';
import { currentIncomeMonth, formatMonthLong, incomeMonthSentence } from './income-month';

describe('income month', () => {
  it('is always the month of today', () => {
    expect(currentIncomeMonth('2026-03-20')).toBe('2026-03');
    expect(currentIncomeMonth('2027-01-01')).toBe('2027-01');
  });
  it('formats in pt-BR', () => {
    expect(formatMonthLong('2026-12')).toBe('dezembro de 2026');
    expect(formatMonthLong('2026-03')).toBe('março de 2026');
  });
  it('writes the read-only sentence with a capital letter', () => {
    expect(incomeMonthSentence('2026-03')).toBe('Renda de Março de 2026 · aparece na descrição dos aportes.');
  });
});
