import type { InstallmentDueDateRange } from '../domain/installments/installment-due-date-range';
import type { CashBoxExtratoSummary } from '../domain/ledger/cash-box-extrato';
import type { LedgerLineMonthGroup } from '../domain/ledger/group-ledger-lines-by-month';
import type { Settings } from '../domain/models/settings';
import { generateLedgerExtratoPdf } from './generate-ledger-extrato-pdf';

export interface CashBoxExtratoPdfInput {
  period: InstallmentDueDateRange;
  /** Rótulo do filtro de tipo ativo (ex.: "Todos", "Aportes", "Resgates"). */
  typeFilterLabel: string;
  /** Nome da caixinha escolhida, ou "Todas". */
  cashBoxLabel: string;
  groups: readonly LedgerLineMonthGroup[];
  summary: CashBoxExtratoSummary;
  settings: Pick<Settings, 'businessName' | 'logoDataUrl'>;
}

export function generateCashBoxExtratoPdf(input: CashBoxExtratoPdfInput): Promise<Uint8Array> {
  return generateLedgerExtratoPdf({
    title: 'Caixinha',
    period: input.period,
    typeFilterLabel: input.typeFilterLabel,
    extraHeaderText: `Caixinha: ${input.cashBoxLabel}`,
    typeLabels: { in: 'Aporte', out: 'Resgate' },
    nameColumnLabel: 'Caixinha',
    lineName: (line) => line.cashBoxName ?? line.label,
    groups: input.groups,
    summary: input.summary,
    settings: input.settings,
  });
}
