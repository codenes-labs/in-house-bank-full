import type { InstallmentDueDateRange } from '../domain/installments/installment-due-date-range';
import type { CashBoxExtratoSummary } from '../domain/ledger/cash-box-extrato';
import type { LedgerLineMonthGroup } from '../domain/ledger/group-ledger-lines-by-month';
import type { Settings } from '../domain/models/settings';
import { generateLedgerExtratoPdf } from './generate-ledger-extrato-pdf';

export interface FreeBalanceExtratoPdfInput {
  period: InstallmentDueDateRange;
  /** Rótulo do filtro de tipo ativo (ex.: "Todos", "Entradas", "Saídas"). */
  typeFilterLabel: string;
  groups: readonly LedgerLineMonthGroup[];
  summary: CashBoxExtratoSummary;
  settings: Pick<Settings, 'businessName' | 'logoDataUrl'>;
}

export function generateFreeBalanceExtratoPdf(input: FreeBalanceExtratoPdfInput): Promise<Uint8Array> {
  return generateLedgerExtratoPdf({
    title: 'Saldo livre',
    period: input.period,
    typeFilterLabel: input.typeFilterLabel,
    typeLabels: { in: 'Entrada', out: 'Saída' },
    nameColumnLabel: 'Descrição',
    lineName: (line) => line.label,
    groups: input.groups,
    summary: input.summary,
    settings: input.settings,
  });
}
