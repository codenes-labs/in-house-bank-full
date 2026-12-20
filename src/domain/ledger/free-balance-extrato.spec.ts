import { describe, expect, it } from 'vitest';
import {
  FREE_BALANCE_EXTRATO_TYPE_FILTER_OPTIONS,
  FreeBalanceExtratoTypeFilter,
  filterFreeBalanceExtratoLines,
  parseFreeBalanceExtratoTypeFilter,
  summarizeFreeBalanceExtrato,
} from './free-balance-extrato';
import { ExtratoKind } from './extrato-kind';
import { LedgerDirection } from './ledger-direction';
import type { LedgerLine } from './ledger-line';

function line(id: string, direction: LedgerDirection, amountCents: number): LedgerLine {
  return { id, date: '2026-12-10', label: id, amountCents, direction, kind: ExtratoKind.FreeBalance };
}

const lines = [
  line('a', LedgerDirection.In, 1000_00),
  line('b', LedgerDirection.In, 250_50),
  line('c', LedgerDirection.Out, 400_00),
];

describe('free-balance-extrato', () => {
  it('oferece Todos, Entradas e Saídas', () => {
    expect(FREE_BALANCE_EXTRATO_TYPE_FILTER_OPTIONS.map((option) => option.label)).toEqual([
      'Todos',
      'Entradas',
      'Saídas',
    ]);
  });

  it('interpreta o filtro e cai em Todos quando inválido', () => {
    expect(parseFreeBalanceExtratoTypeFilter('ENTRIES')).toBe(FreeBalanceExtratoTypeFilter.Entries);
    expect(parseFreeBalanceExtratoTypeFilter('EXITS')).toBe(FreeBalanceExtratoTypeFilter.Exits);
    expect(parseFreeBalanceExtratoTypeFilter('x')).toBe(FreeBalanceExtratoTypeFilter.All);
    expect(parseFreeBalanceExtratoTypeFilter(null)).toBe(FreeBalanceExtratoTypeFilter.All);
  });

  it('filtra por sentido do movimento', () => {
    expect(filterFreeBalanceExtratoLines(lines, FreeBalanceExtratoTypeFilter.All)).toHaveLength(3);
    expect(filterFreeBalanceExtratoLines(lines, FreeBalanceExtratoTypeFilter.Entries).map((l) => l.id)).toEqual([
      'a',
      'b',
    ]);
    expect(filterFreeBalanceExtratoLines(lines, FreeBalanceExtratoTypeFilter.Exits).map((l) => l.id)).toEqual(['c']);
  });

  it('Todos mostra entrou, saiu e saldo líquido com contagem', () => {
    const { cards } = summarizeFreeBalanceExtrato(lines, FreeBalanceExtratoTypeFilter.All);
    expect(cards).toEqual([
      { key: 'in', label: 'Total que entrou', count: 2, cents: 1250_50 },
      { key: 'out', label: 'Total que saiu', count: 1, cents: 400_00 },
      { key: 'net', label: 'Saldo líquido do período', count: 3, cents: 850_50 },
    ]);
  });

  it('Entradas e Saídas mostram só o card do tipo', () => {
    expect(summarizeFreeBalanceExtrato(lines, FreeBalanceExtratoTypeFilter.Entries).cards.map((c) => c.key)).toEqual([
      'in',
    ]);
    expect(summarizeFreeBalanceExtrato(lines, FreeBalanceExtratoTypeFilter.Exits).cards.map((c) => c.key)).toEqual([
      'out',
    ]);
  });

  it('saldo líquido pode ser negativo e período vazio zera tudo', () => {
    const negative = summarizeFreeBalanceExtrato([line('x', LedgerDirection.Out, 50_00)], FreeBalanceExtratoTypeFilter.All);
    expect(negative.cards[2].cents).toBe(-50_00);
    const empty = summarizeFreeBalanceExtrato([], FreeBalanceExtratoTypeFilter.All);
    expect(empty.cards.map((c) => [c.count, c.cents])).toEqual([[0, 0], [0, 0], [0, 0]]);
  });
});
