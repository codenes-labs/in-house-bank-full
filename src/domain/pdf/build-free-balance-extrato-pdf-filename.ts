import type { InstallmentDueDateRange } from '../installments/installment-due-date-range';
import { FreeBalanceExtratoTypeFilter } from '../ledger/free-balance-extrato';

const TYPE_SLUG: Record<FreeBalanceExtratoTypeFilter, string> = {
  [FreeBalanceExtratoTypeFilter.All]: 'todos',
  [FreeBalanceExtratoTypeFilter.Entries]: 'entradas',
  [FreeBalanceExtratoTypeFilter.Exits]: 'saidas',
};

/** Padrão: `extrato-saldo-livre-{tipo}-{de}_{ate}.pdf`. */
export function buildFreeBalanceExtratoPdfFilename(
  range: InstallmentDueDateRange,
  typeFilter: FreeBalanceExtratoTypeFilter,
): string {
  return `extrato-saldo-livre-${TYPE_SLUG[typeFilter]}-${range.from}_${range.to}.pdf`;
}
