import { PDFDocument } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import {
  ALL_CASH_BOXES,
  CASH_BOX_EXTRATO_TYPE_FILTER_OPTIONS,
  filterCashBoxExtratoLines,
  summarizeCashBoxExtrato,
} from '../domain/ledger/cash-box-extrato';
import { ExtratoKind } from '../domain/ledger/extrato-kind';
import { groupLedgerLinesByMonth } from '../domain/ledger/group-ledger-lines-by-month';
import { LedgerDirection } from '../domain/ledger/ledger-direction';
import type { LedgerLine } from '../domain/ledger/ledger-line';
import { generateCashBoxExtratoPdf } from './generate-cash-box-extrato-pdf';

function makeLines(count: number): LedgerLine[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `m${index}`,
    date: `2026-12-${String((index % 27) + 1).padStart(2, '0')}`,
    label: index % 2 === 0 ? 'Aporte em Viagem 2026' : 'Resgate de Reserva',
    amountCents: 100_00 + index * 1_00,
    direction: index % 2 === 0 ? LedgerDirection.In : LedgerDirection.Out,
    kind: ExtratoKind.CashBox,
    cashBoxId: index % 2 === 0 ? 'c1' : 'c2',
    cashBoxName: index % 2 === 0 ? 'Viagem 2026' : 'Reserva com nome bem comprido para testar corte',
  }));
}

async function build(lines: LedgerLine[], filterIndex: number) {
  const option = CASH_BOX_EXTRATO_TYPE_FILTER_OPTIONS[filterIndex];
  const visible = filterCashBoxExtratoLines(lines, option.value, ALL_CASH_BOXES);
  return generateCashBoxExtratoPdf({
    period: { from: '2026-12-01', to: '2026-12-31' },
    typeFilterLabel: option.label,
    cashBoxLabel: 'Todas',
    groups: groupLedgerLinesByMonth(visible),
    summary: summarizeCashBoxExtrato(visible, option.value),
    settings: { businessName: 'Demo In House Bank' },
  });
}

describe('generateCashBoxExtratoPdf', () => {
  it.each(CASH_BOX_EXTRATO_TYPE_FILTER_OPTIONS.map((option, index) => [option.label, index] as const))(
    'gera PDF válido com o filtro %s',
    async (_label, index) => {
      const bytes = await build(makeLines(9), index);
      expect(String.fromCharCode(...bytes.slice(0, 4))).toBe('%PDF');
      expect((await PDFDocument.load(bytes)).getPageCount()).toBeGreaterThanOrEqual(1);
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
});

describe('generateCashBoxExtratoPdf com texto não latino', () => {
  it('não falha com emoji e alfabeto não latino no nome da caixinha', async () => {
    const lines = makeLines(4).map((line) => ({ ...line, cashBoxName: 'Viagem 🚀 日本語' }));
    const bytes = await generateCashBoxExtratoPdf({
      period: { from: '2026-12-01', to: '2026-12-31' },
      typeFilterLabel: 'Todos',
      cashBoxLabel: '日本語 🚀',
      groups: groupLedgerLinesByMonth(lines),
      summary: summarizeCashBoxExtrato(lines, CASH_BOX_EXTRATO_TYPE_FILTER_OPTIONS[0].value),
      settings: { businessName: 'Empresa 🚀' },
    });
    expect(String.fromCharCode(...bytes.slice(0, 4))).toBe('%PDF');
  });
});
