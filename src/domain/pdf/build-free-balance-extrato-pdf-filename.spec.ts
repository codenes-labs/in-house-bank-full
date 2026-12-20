import { describe, expect, it } from 'vitest';
import { FreeBalanceExtratoTypeFilter } from '../ledger/free-balance-extrato';
import { buildFreeBalanceExtratoPdfFilename } from './build-free-balance-extrato-pdf-filename';

const range = { from: '2026-12-01', to: '2026-12-31' };

describe('buildFreeBalanceExtratoPdfFilename', () => {
  it.each([
    [FreeBalanceExtratoTypeFilter.All, 'todos'],
    [FreeBalanceExtratoTypeFilter.Entries, 'entradas'],
    [FreeBalanceExtratoTypeFilter.Exits, 'saidas'],
  ] as const)('usa o tipo %s no nome', (filter, slug) => {
    expect(buildFreeBalanceExtratoPdfFilename(range, filter)).toBe(
      `extrato-saldo-livre-${slug}-2026-12-01_2026-12-31.pdf`,
    );
  });
});
