import { InstallmentStatus } from '../enums/installment-status';
import type { InstallmentExtratoLine } from './build-installment-extrato';
import { InstallmentExtratoStatusFilter } from './filter-installment-extrato';

export type InstallmentExtratoTotalKey = 'total' | 'paid' | 'pending' | 'overdue';

export interface InstallmentExtratoTotalItem {
  key: InstallmentExtratoTotalKey;
  label: string;
  count: number;
  cents: number;
}

export interface InstallmentExtratoSummary {
  headline: InstallmentExtratoTotalItem;
  /** Só com o filtro Todos: recebido, pendente e em atraso. */
  breakdown: InstallmentExtratoTotalItem[];
}

function totalOf(
  lines: readonly InstallmentExtratoLine[],
  key: InstallmentExtratoTotalKey,
  label: string,
  status?: InstallmentStatus,
): InstallmentExtratoTotalItem {
  const selected = status === undefined ? lines : lines.filter((line) => line.status === status);
  return {
    key,
    label,
    count: selected.length,
    cents: selected.reduce((sum, line) => sum + line.amountCents, 0),
  };
}

/**
 * Totais do PDF de parcelamento, sobre as linhas já filtradas.
 * O status de cada linha vem de `deriveInstallmentStatus` (atraso = vencida e não paga).
 */
export function summarizeInstallmentExtrato(
  lines: readonly InstallmentExtratoLine[],
  filter: InstallmentExtratoStatusFilter,
): InstallmentExtratoSummary {
  switch (filter) {
    case InstallmentExtratoStatusFilter.Paid:
      return { headline: totalOf(lines, 'paid', 'Total recebido'), breakdown: [] };
    case InstallmentExtratoStatusFilter.Pending:
      return { headline: totalOf(lines, 'pending', 'Total pendente (inclui em atraso)'), breakdown: [] };
    case InstallmentExtratoStatusFilter.Overdue:
      return { headline: totalOf(lines, 'overdue', 'Total em atraso'), breakdown: [] };
    default:
      return {
        headline: totalOf(lines, 'total', 'Total do período'),
        breakdown: [
          totalOf(lines, 'paid', 'Recebido', InstallmentStatus.Paid),
          totalOf(lines, 'pending', 'Pendente', InstallmentStatus.Pending),
          totalOf(lines, 'overdue', 'Em atraso', InstallmentStatus.Overdue),
        ],
      };
  }
}
