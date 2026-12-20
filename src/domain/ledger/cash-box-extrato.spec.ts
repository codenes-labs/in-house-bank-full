import { describe, expect, it } from 'vitest';
import {
  CASH_BOX_EXTRATO_TYPE_FILTER_OPTIONS,
  CashBoxExtratoTypeFilter,
  ALL_CASH_BOXES,
  filterCashBoxExtratoLines,
  parseCashBoxExtratoTypeFilter,
  summarizeCashBoxExtrato,
} from './cash-box-extrato';
import { ExtratoKind } from './extrato-kind';
import { LedgerDirection } from './ledger-direction';
import type { LedgerLine } from './ledger-line';

function line(id: string, direction: LedgerDirection, amountCents: number, cashBoxId = 'c1'): LedgerLine {
  return {
    id,
    date: '2026-12-10',
    label: id,
    amountCents,
    direction,
    kind: ExtratoKind.CashBox,
    cashBoxId,
    cashBoxName: cashBoxId === 'c1' ? 'Reserva' : 'Viagem',
  };
}

const LINES: LedgerLine[] = [
  line('a1', LedgerDirection.In, 10_000),
  line('a2', LedgerDirection.In, 5_000, 'c2'),
  line('r1', LedgerDirection.Out, 3_000),
  line('r2', LedgerDirection.Out, 12_000, 'c2'),
];

describe('filterCashBoxExtratoLines', () => {
  it('Todos mantém aportes e resgates', () => {
    expect(filterCashBoxExtratoLines(LINES, CashBoxExtratoTypeFilter.All, ALL_CASH_BOXES)).toHaveLength(4);
  });

  it('Aportes mantém só entradas', () => {
    const ids = filterCashBoxExtratoLines(LINES, CashBoxExtratoTypeFilter.Deposits, ALL_CASH_BOXES).map((l) => l.id);
    expect(ids).toEqual(['a1', 'a2']);
  });

  it('Resgates mantém só saídas', () => {
    const ids = filterCashBoxExtratoLines(LINES, CashBoxExtratoTypeFilter.Withdrawals, ALL_CASH_BOXES).map((l) => l.id);
    expect(ids).toEqual(['r1', 'r2']);
  });

  it('filtra por caixinha e combina com o tipo', () => {
    expect(filterCashBoxExtratoLines(LINES, CashBoxExtratoTypeFilter.All, 'c2').map((l) => l.id)).toEqual(['a2', 'r2']);
    expect(filterCashBoxExtratoLines(LINES, CashBoxExtratoTypeFilter.Deposits, 'c2').map((l) => l.id)).toEqual(['a2']);
  });
});

describe('parseCashBoxExtratoTypeFilter', () => {
  it('aceita valores conhecidos e cai em Todos', () => {
    expect(parseCashBoxExtratoTypeFilter('DEPOSITS')).toBe(CashBoxExtratoTypeFilter.Deposits);
    expect(parseCashBoxExtratoTypeFilter('x')).toBe(CashBoxExtratoTypeFilter.All);
    expect(parseCashBoxExtratoTypeFilter(null)).toBe(CashBoxExtratoTypeFilter.All);
  });

  it('expõe os rótulos Todos, Aportes e Resgates', () => {
    expect(CASH_BOX_EXTRATO_TYPE_FILTER_OPTIONS.map((o) => o.label)).toEqual(['Todos', 'Aportes', 'Resgates']);
  });
});

describe('summarizeCashBoxExtrato', () => {
  it('Todos: entrou, saiu e saldo líquido com contagem', () => {
    const summary = summarizeCashBoxExtrato(LINES, CashBoxExtratoTypeFilter.All);
    expect(summary.cards.map((c) => [c.key, c.cents, c.count])).toEqual([
      ['in', 15_000, 2],
      ['out', 15_000, 2],
      ['net', 0, 4],
    ]);
    expect(summary.cards.map((c) => c.label)).toEqual([
      'Total que entrou',
      'Total que saiu',
      'Saldo líquido do período',
    ]);
  });

  it('saldo líquido pode ser negativo', () => {
    const summary = summarizeCashBoxExtrato([line('r', LedgerDirection.Out, 700)], CashBoxExtratoTypeFilter.All);
    expect(summary.cards.find((c) => c.key === 'net')?.cents).toBe(-700);
  });

  it('Aportes mostra só o card que entrou; Resgates só o que saiu', () => {
    const deposits = summarizeCashBoxExtrato(
      filterCashBoxExtratoLines(LINES, CashBoxExtratoTypeFilter.Deposits, ALL_CASH_BOXES),
      CashBoxExtratoTypeFilter.Deposits,
    );
    expect(deposits.cards.map((c) => [c.key, c.cents, c.count])).toEqual([['in', 15_000, 2]]);
    const withdrawals = summarizeCashBoxExtrato(
      filterCashBoxExtratoLines(LINES, CashBoxExtratoTypeFilter.Withdrawals, ALL_CASH_BOXES),
      CashBoxExtratoTypeFilter.Withdrawals,
    );
    expect(withdrawals.cards.map((c) => [c.key, c.cents, c.count])).toEqual([['out', 15_000, 2]]);
  });

  it('sem movimentos zera tudo', () => {
    const summary = summarizeCashBoxExtrato([], CashBoxExtratoTypeFilter.All);
    expect(summary.cards.every((c) => c.cents === 0 && c.count === 0)).toBe(true);
  });
});
