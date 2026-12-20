import { PDFDocument } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import {
  FREE_BALANCE_EXTRATO_TYPE_FILTER_OPTIONS,
  filterFreeBalanceExtratoLines,
  summarizeFreeBalanceExtrato,
} from '../domain/ledger/free-balance-extrato';
import { ExtratoKind } from '../domain/ledger/extrato-kind';
import { groupLedgerLinesByMonth } from '../domain/ledger/group-ledger-lines-by-month';
import { LedgerDirection } from '../domain/ledger/ledger-direction';
import type { LedgerLine } from '../domain/ledger/ledger-line';
import { generateFreeBalanceExtratoPdf } from './generate-free-balance-extrato-pdf';

function makeLines(count: number, label = 'Entrada no saldo livre'): LedgerLine[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `m${index}`,
    date: `2026-12-${String((index % 27) + 1).padStart(2, '0')}`,
    label: index % 2 === 0 ? label : 'Resgate do saldo livre',
    amountCents: 100_00 + index * 1_00,
    direction: index % 2 === 0 ? LedgerDirection.In : LedgerDirection.Out,
    kind: ExtratoKind.FreeBalance,
  }));
}

async function build(lines: LedgerLine[], filterIndex: number) {
  const option = FREE_BALANCE_EXTRATO_TYPE_FILTER_OPTIONS[filterIndex];
  const visible = filterFreeBalanceExtratoLines(lines, option.value);
  return generateFreeBalanceExtratoPdf({
    period: { from: '2026-12-01', to: '2026-12-31' },
    typeFilterLabel: option.label,
    groups: groupLedgerLinesByMonth(visible),
    summary: summarizeFreeBalanceExtrato(visible, option.value),
    settings: { businessName: 'Demo In House Bank' },
  });
}

describe('generateFreeBalanceExtratoPdf', () => {
  it.each(FREE_BALANCE_EXTRATO_TYPE_FILTER_OPTIONS.map((option, index) => [option.label, index] as const))(
    'gera PDF válido com o filtro %s',
    async (_label, index) => {
      const bytes = await build(makeLines(9), index);
      expect(String.fromCharCode(...bytes.slice(0, 4))).toBe('%PDF');
    },
  );

  it('quebra em várias páginas quando há muitos movimentos', async () => {
    const bytes = await build(makeLines(80), 0);
    expect((await PDFDocument.load(bytes)).getPageCount()).toBeGreaterThan(1);
  });

  it('gera PDF sem movimentos', async () => {
    const bytes = await build([], 0);
    expect(String.fromCharCode(...bytes.slice(0, 4))).toBe('%PDF');
  });

  it('não falha com emoji e texto não latino na descrição', async () => {
    const bytes = await build(makeLines(4, 'Presente 🎁 日本語 ñ\nlinha 2'), 0);
    expect(String.fromCharCode(...bytes.slice(0, 4))).toBe('%PDF');
  });
});
