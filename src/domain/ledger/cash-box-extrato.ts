import { LedgerDirection } from './ledger-direction';
import type { LedgerLine } from './ledger-line';

export const CashBoxExtratoTypeFilter = {
  All: 'ALL',
  Deposits: 'DEPOSITS',
  Withdrawals: 'WITHDRAWALS',
} as const;

export type CashBoxExtratoTypeFilter =
  (typeof CashBoxExtratoTypeFilter)[keyof typeof CashBoxExtratoTypeFilter];

export const CASH_BOX_EXTRATO_TYPE_FILTER_OPTIONS: readonly {
  value: CashBoxExtratoTypeFilter;
  label: string;
}[] = [
  { value: CashBoxExtratoTypeFilter.All, label: 'Todos' },
  { value: CashBoxExtratoTypeFilter.Deposits, label: 'Aportes' },
  { value: CashBoxExtratoTypeFilter.Withdrawals, label: 'Resgates' },
];

/** Valor do seletor de caixinha que não restringe nenhuma. */
export const ALL_CASH_BOXES = 'ALL';

export function parseCashBoxExtratoTypeFilter(raw: string | null): CashBoxExtratoTypeFilter {
  const match = CASH_BOX_EXTRATO_TYPE_FILTER_OPTIONS.find((option) => option.value === raw);
  return match?.value ?? CashBoxExtratoTypeFilter.All;
}

/** Aporte = entrada (`In`), resgate = saída (`Out`), como já definido no ledger. */
export function filterCashBoxExtratoLines(
  lines: readonly LedgerLine[],
  typeFilter: CashBoxExtratoTypeFilter,
  cashBoxId: string,
): LedgerLine[] {
  return lines.filter((line) => {
    if (cashBoxId !== ALL_CASH_BOXES && line.cashBoxId !== cashBoxId) {
      return false;
    }
    if (typeFilter === CashBoxExtratoTypeFilter.Deposits) {
      return line.direction === LedgerDirection.In;
    }
    if (typeFilter === CashBoxExtratoTypeFilter.Withdrawals) {
      return line.direction === LedgerDirection.Out;
    }
    return true;
  });
}

/** Card que o filtro de tipo realça na tela. */
export function cashBoxHighlightedKey(typeFilter: CashBoxExtratoTypeFilter): CashBoxExtratoTotalKey | null {
  if (typeFilter === CashBoxExtratoTypeFilter.Deposits) {
    return 'in';
  }
  return typeFilter === CashBoxExtratoTypeFilter.Withdrawals ? 'out' : null;
}

export type CashBoxExtratoTotalKey = 'in' | 'out' | 'net';

export interface CashBoxExtratoTotalItem {
  key: CashBoxExtratoTotalKey;
  label: string;
  /** Movimentos que compõem o valor. */
  count: number;
  /** Pode ser negativo no saldo líquido. */
  cents: number;
}

export interface CashBoxExtratoSummary {
  cards: CashBoxExtratoTotalItem[];
}

/**
 * Totais do extrato da Caixinha (tela e PDF usam esta mesma conta).
 * Todos: entrou, saiu e saldo líquido (entrou menos saiu). Aportes/Resgates: só o card do tipo.
 */
export function summarizeCashBoxExtrato(
  lines: readonly LedgerLine[],
  typeFilter: CashBoxExtratoTypeFilter,
): CashBoxExtratoSummary {
  const deposits = lines.filter((line) => line.direction === LedgerDirection.In);
  const withdrawals = lines.filter((line) => line.direction === LedgerDirection.Out);
  const sum = (items: readonly LedgerLine[]) => items.reduce((total, line) => total + line.amountCents, 0);
  const entered: CashBoxExtratoTotalItem = {
    key: 'in',
    label: 'Total que entrou',
    count: deposits.length,
    cents: sum(deposits),
  };
  const left: CashBoxExtratoTotalItem = {
    key: 'out',
    label: 'Total que saiu',
    count: withdrawals.length,
    cents: sum(withdrawals),
  };
  if (typeFilter === CashBoxExtratoTypeFilter.Deposits) {
    return { cards: [entered] };
  }
  if (typeFilter === CashBoxExtratoTypeFilter.Withdrawals) {
    return { cards: [left] };
  }
  return {
    cards: [
      entered,
      left,
      { key: 'net', label: 'Saldo líquido do período', count: lines.length, cents: entered.cents - left.cents },
    ],
  };
}
