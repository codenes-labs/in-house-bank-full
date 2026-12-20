import { InstallmentStatus } from '../enums/installment-status';
import type { InstallmentPlan } from '../models/installment-plan';
import {
  groupInstallmentExtratoByMonth,
  type InstallmentExtratoLine,
  type InstallmentExtratoMonthGroup,
} from './build-installment-extrato';
import { installmentDueDateInRange, type InstallmentDueDateRange } from './installment-due-date-range';

export const InstallmentExtratoStatusFilter = {
  All: 'ALL',
  Pending: 'PENDING',
  Paid: 'PAID',
  Overdue: 'OVERDUE',
} as const;

export type InstallmentExtratoStatusFilter =
  (typeof InstallmentExtratoStatusFilter)[keyof typeof InstallmentExtratoStatusFilter];

export const INSTALLMENT_EXTRATO_STATUS_FILTER_OPTIONS: readonly {
  value: InstallmentExtratoStatusFilter;
  label: string;
}[] = [
  { value: InstallmentExtratoStatusFilter.All, label: 'Todos' },
  { value: InstallmentExtratoStatusFilter.Pending, label: 'Pendentes' },
  { value: InstallmentExtratoStatusFilter.Paid, label: 'Quitados' },
  { value: InstallmentExtratoStatusFilter.Overdue, label: 'Atrasados' },
];

const OVERDUE_GROUP_KEY = 'overdue';

export function parseInstallmentExtratoStatusFilter(raw: string | null): InstallmentExtratoStatusFilter {
  const match = INSTALLMENT_EXTRATO_STATUS_FILTER_OPTIONS.find((option) => option.value === raw);
  return match?.value ?? InstallmentExtratoStatusFilter.All;
}

/** Status comes from `deriveInstallmentStatus` (already on each line). Pendentes = Pending + Overdue, overdue first. */
export function filterInstallmentExtratoLines(
  lines: readonly InstallmentExtratoLine[],
  filter: InstallmentExtratoStatusFilter,
): InstallmentExtratoLine[] {
  switch (filter) {
    case InstallmentExtratoStatusFilter.Paid:
      return lines.filter((line) => line.status === InstallmentStatus.Paid);
    case InstallmentExtratoStatusFilter.Overdue:
      return lines.filter((line) => line.status === InstallmentStatus.Overdue);
    case InstallmentExtratoStatusFilter.Pending:
      return [
        ...lines.filter((line) => line.status === InstallmentStatus.Overdue),
        ...lines.filter((line) => line.status === InstallmentStatus.Pending),
      ];
    default:
      return [...lines];
  }
}

/** In Pendentes, overdue lines form a first group; otherwise lines are grouped by due month. */
export function groupInstallmentExtratoByStatusFilter(
  lines: readonly InstallmentExtratoLine[],
  filter: InstallmentExtratoStatusFilter,
): InstallmentExtratoMonthGroup[] {
  if (filter !== InstallmentExtratoStatusFilter.Pending) {
    return groupInstallmentExtratoByMonth(lines);
  }
  const overdue = lines.filter((line) => line.status === InstallmentStatus.Overdue);
  const rest = lines.filter((line) => line.status !== InstallmentStatus.Overdue);
  const monthGroups = groupInstallmentExtratoByMonth(rest);
  if (overdue.length === 0) {
    return monthGroups;
  }
  return [{ yearMonth: OVERDUE_GROUP_KEY, label: 'Atrasados', lines: overdue }, ...monthGroups];
}

export function countInstallmentPlansRegisteredInRange(
  plans: readonly InstallmentPlan[],
  range: InstallmentDueDateRange,
): number {
  return plans.filter((plan) => installmentDueDateInRange(plan.issueDate, range)).length;
}
