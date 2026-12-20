import type { InstallmentDueDateRange } from '../installments/installment-due-date-range';

/** Padrão: `extrato-divisoes-{de}_{ate}.pdf`. */
export function buildIncomeSplitReportPdfFilename(range: InstallmentDueDateRange): string {
  return `extrato-divisoes-${range.from}_${range.to}.pdf`;
}
