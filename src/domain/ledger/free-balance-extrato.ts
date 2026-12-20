import {
  CashBoxExtratoTypeFilter,
  summarizeCashBoxExtrato,
  type CashBoxExtratoSummary,
  type CashBoxExtratoTotalKey,
} from './cash-box-extrato';
import { LedgerDirection } from './ledger-direction';
import type { LedgerLine } from './ledger-line';

export const FreeBalanceExtratoTypeFilter = {
  All: 'ALL',
  Entries: 'ENTRIES',
  Exits: 'EXITS',
} as const;

export type FreeBalanceExtratoTypeFilter =
  (typeof FreeBalanceExtratoTypeFilter)[keyof typeof FreeBalanceExtratoTypeFilter];

export const FREE_BALANCE_EXTRATO_TYPE_FILTER_OPTIONS: readonly {
  value: FreeBalanceExtratoTypeFilter;
  label: string;
}[] = [
  { value: FreeBalanceExtratoTypeFilter.All, label: 'Todos' },
  { value: FreeBalanceExtratoTypeFilter.Entries, label: 'Entradas' },
  { value: FreeBalanceExtratoTypeFilter.Exits, label: 'Saídas' },
];

export function parseFreeBalanceExtratoTypeFilter(raw: string | null): FreeBalanceExtratoTypeFilter {
  const match = FREE_BALANCE_EXTRATO_TYPE_FILTER_OPTIONS.find((option) => option.value === raw);
  return match?.value ?? FreeBalanceExtratoTypeFilter.All;
}

/** Entrada = `In`, saída = `Out`, como já definido no ledger do saldo livre. */
export function filterFreeBalanceExtratoLines(
  lines: readonly LedgerLine[],
  typeFilter: FreeBalanceExtratoTypeFilter,
): LedgerLine[] {
  return lines.filter((line) => {
    if (typeFilter === FreeBalanceExtratoTypeFilter.Entries) {
      return line.direction === LedgerDirection.In;
    }
    if (typeFilter === FreeBalanceExtratoTypeFilter.Exits) {
      return line.direction === LedgerDirection.Out;
    }
    return true;
  });
}

const TO_CASH_BOX_FILTER: Record<FreeBalanceExtratoTypeFilter, CashBoxExtratoTypeFilter> = {
  [FreeBalanceExtratoTypeFilter.All]: CashBoxExtratoTypeFilter.All,
  [FreeBalanceExtratoTypeFilter.Entries]: CashBoxExtratoTypeFilter.Deposits,
  [FreeBalanceExtratoTypeFilter.Exits]: CashBoxExtratoTypeFilter.Withdrawals,
};

/** Mesma conta do extrato da Caixinha (tela e PDF). */
export function summarizeFreeBalanceExtrato(
  lines: readonly LedgerLine[],
  typeFilter: FreeBalanceExtratoTypeFilter,
): CashBoxExtratoSummary {
  return summarizeCashBoxExtrato(lines, TO_CASH_BOX_FILTER[typeFilter]);
}

/** Card que o filtro de tipo realça na tela. */
export function freeBalanceHighlightedKey(typeFilter: FreeBalanceExtratoTypeFilter): CashBoxExtratoTotalKey | null {
  if (typeFilter === FreeBalanceExtratoTypeFilter.Entries) {
    return 'in';
  }
  return typeFilter === FreeBalanceExtratoTypeFilter.Exits ? 'out' : null;
}
