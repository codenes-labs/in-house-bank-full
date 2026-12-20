import { InstallmentExtratoStatusFilter } from '../installments/filter-installment-extrato';
import type { InstallmentDueDateRange } from '../installments/installment-due-date-range';

const STATUS_SLUG: Record<InstallmentExtratoStatusFilter, string> = {
  [InstallmentExtratoStatusFilter.All]: 'todos',
  [InstallmentExtratoStatusFilter.Pending]: 'pendentes',
  [InstallmentExtratoStatusFilter.Paid]: 'quitados',
  [InstallmentExtratoStatusFilter.Overdue]: 'atrasados',
};

/** Padrão: `extrato-parcelamento-{status}-{de}_{ate}.pdf`. */
export function buildInstallmentExtratoPdfFilename(
  range: InstallmentDueDateRange,
  statusFilter: InstallmentExtratoStatusFilter,
): string {
  return `extrato-parcelamento-${STATUS_SLUG[statusFilter]}-${range.from}_${range.to}.pdf`;
}
