import { describe, expect, it } from 'vitest';
import { CashBoxExtratoTypeFilter } from '../ledger/cash-box-extrato';
import { buildCashBoxExtratoPdfFilename } from './build-cash-box-extrato-pdf-filename';

const range = { from: '2026-12-01', to: '2026-12-31' };

describe('buildCashBoxExtratoPdfFilename', () => {
  it.each([
    [CashBoxExtratoTypeFilter.All, 'todos'],
    [CashBoxExtratoTypeFilter.Deposits, 'aportes'],
    [CashBoxExtratoTypeFilter.Withdrawals, 'resgates'],
  ] as const)('usa o tipo %s no nome', (filter, slug) => {
    expect(buildCashBoxExtratoPdfFilename(range, filter, null)).toBe(
      `extrato-caixinha-${slug}-todas-2026-12-01_2026-12-31.pdf`,
    );
  });

  it('inclui o nome da caixinha sem acento nem símbolo', () => {
    expect(buildCashBoxExtratoPdfFilename(range, CashBoxExtratoTypeFilter.Deposits, 'Viagem São Paulo 2026!')).toBe(
      'extrato-caixinha-aportes-viagem-sao-paulo-2026-2026-12-01_2026-12-31.pdf',
    );
  });

  it('limita o tamanho do nome da caixinha no arquivo', () => {
    const name = buildCashBoxExtratoPdfFilename(range, CashBoxExtratoTypeFilter.All, 'a'.repeat(120));
    expect(name).toBe(`extrato-caixinha-todos-${'a'.repeat(40)}-2026-12-01_2026-12-31.pdf`);
    expect(name.length).toBeLessThan(100);
  });

  it('não deixa hífen sobrando ao cortar o nome', () => {
    const name = buildCashBoxExtratoPdfFilename(range, CashBoxExtratoTypeFilter.All, `${'a'.repeat(39)} b`);
    expect(name).toContain(`todos-${'a'.repeat(39)}-2026`);
  });

  it('usa "caixinha" quando o nome não tem letras nem números', () => {
    expect(buildCashBoxExtratoPdfFilename(range, CashBoxExtratoTypeFilter.All, '***')).toBe(
      'extrato-caixinha-todos-caixinha-2026-12-01_2026-12-31.pdf',
    );
  });
});
