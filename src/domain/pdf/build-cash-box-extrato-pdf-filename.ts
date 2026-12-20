import type { InstallmentDueDateRange } from '../installments/installment-due-date-range';
import { CashBoxExtratoTypeFilter } from '../ledger/cash-box-extrato';

const TYPE_SLUG: Record<CashBoxExtratoTypeFilter, string> = {
  [CashBoxExtratoTypeFilter.All]: 'todos',
  [CashBoxExtratoTypeFilter.Deposits]: 'aportes',
  [CashBoxExtratoTypeFilter.Withdrawals]: 'resgates',
};

const MAX_BOX_SLUG_LENGTH = 40;

function slugify(text: string): string {
  const slug = text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, MAX_BOX_SLUG_LENGTH)
    .replace(/-+$/g, '');
  return slug || 'caixinha';
}

/** Padrão: `extrato-caixinha-{tipo}-{caixinha}-{de}_{ate}.pdf`; `cashBoxName` nulo = todas as caixinhas. */
export function buildCashBoxExtratoPdfFilename(
  range: InstallmentDueDateRange,
  typeFilter: CashBoxExtratoTypeFilter,
  cashBoxName: string | null,
): string {
  const box = cashBoxName === null ? 'todas' : slugify(cashBoxName);
  return `extrato-caixinha-${TYPE_SLUG[typeFilter]}-${box}-${range.from}_${range.to}.pdf`;
}
