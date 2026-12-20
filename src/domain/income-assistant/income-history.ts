import { installmentDueDateInRange, type InstallmentDueDateRange } from '../installments/installment-due-date-range';
import type { IncomeSplitPlan } from './build-income-split-plan';
import type { IncomeSplitApplication, IncomeSplitApplicationLine } from './income-assistant-config';

export const VISIBLE_INCOME_APPLICATIONS = 5;

/** Mais recentes primeiro: data de aplicação; no empate, a salva por último. */
export function recentApplications(applications: readonly IncomeSplitApplication[]): IncomeSplitApplication[] {
  return applications
    .map((application, index) => ({ application, index }))
    .sort((a, b) => b.application.appliedOn.localeCompare(a.application.appliedOn) || b.index - a.index)
    .map((item) => item.application);
}

export function splitVisibleApplications(
  applications: readonly IncomeSplitApplication[],
  showAll: boolean,
): { visible: IncomeSplitApplication[]; hiddenCount: number } {
  const ordered = recentApplications(applications);
  if (showAll) {
    return { visible: ordered, hiddenCount: 0 };
  }
  return {
    visible: ordered.slice(0, VISIBLE_INCOME_APPLICATIONS),
    hiddenCount: Math.max(0, ordered.length - VISIBLE_INCOME_APPLICATIONS),
  };
}

/** Linhas guardadas no registro: o que foi para o Saldo livre e para cada caixinha. */
export function applicationLinesFromPlan(plan: IncomeSplitPlan): IncomeSplitApplicationLine[] {
  return plan.lines
    .filter((line) => line.amountCents > 0)
    .map((line): IncomeSplitApplicationLine => {
      const base = { name: line.name, amountCents: line.amountCents };
      if (line.destination.kind === 'free-balance') {
        return { ...base, destination: 'Saldo livre', destinationKind: 'free-balance' };
      }
      if (line.destination.kind === 'cash-box') {
        return { ...base, destination: line.destination.cashBoxName, destinationKind: 'cash-box', cashBoxId: line.destination.cashBoxId };
      }
      return { ...base, destination: 'Sem caixinha' };
    });
}

export interface IncomeReportMonthGroup {
  /** `YYYY-MM` da data de aplicação. */
  month: string;
  applications: IncomeSplitApplication[];
  totalCents: number;
}

export interface IncomeReportSummary {
  count: number;
  totalCents: number;
  freeBalanceCents: number;
  cashBoxCents: number;
  freeBalancePercent: number;
  cashBoxPercent: number;
  /** Registros antigos sem detalhe: entram no total, mas não nos percentuais. */
  withoutDetailCount: number;
}

/** Divisões aplicadas dentro do período (datas incluídas), mais recentes primeiro. */
export function filterApplicationsByPeriod(
  applications: readonly IncomeSplitApplication[],
  range: InstallmentDueDateRange,
): IncomeSplitApplication[] {
  return recentApplications(applications).filter((item) => installmentDueDateInRange(item.appliedOn, range));
}

/**
 * Agrupa por mês da data de aplicação, com subtotal da renda. Mantém a ordem recebida (use a lista de
 * `filterApplicationsByPeriod` ou `recentApplications`): reordenar aqui desfaria o desempate do mesmo dia.
 */
export function groupApplicationsByMonth(applications: readonly IncomeSplitApplication[]): IncomeReportMonthGroup[] {
  const groups: IncomeReportMonthGroup[] = [];
  for (const application of applications) {
    const month = application.appliedOn.slice(0, 7);
    const last = groups[groups.length - 1];
    if (last && last.month === month) {
      last.applications.push(application);
      last.totalCents += application.incomeCents;
    } else {
      groups.push({ month, applications: [application], totalCents: application.incomeCents });
    }
  }
  return groups;
}

/** Posição da divisão no mês inteiro (1 = a primeira); null quando é a única do mês. */
export function monthDivisionOrder(
  all: readonly IncomeSplitApplication[],
  application: IncomeSplitApplication,
): number | null {
  const month = application.appliedOn.slice(0, 7);
  const sameMonth = recentApplications(all).filter((item) => item.appliedOn.startsWith(month));
  if (sameMonth.length < 2) {
    return null;
  }
  return sameMonth.length - sameMonth.findIndex((item) => item.id === application.id);
}

/** Nota dos registros antigos sem detalhe, que entram no total mas não nos percentuais. */
export function incomeSplitSummaryNote(withoutDetailCount: number): string | null {
  if (withoutDetailCount <= 0) {
    return null;
  }
  return withoutDetailCount === 1
    ? '1 registro antigo, sem detalhe, entra no total, mas não nos percentuais do Saldo livre e das caixinhas.'
    : `${withoutDetailCount} registros antigos, sem detalhe, entram no total, mas não nos percentuais do Saldo livre e das caixinhas.`;
}

function isFreeBalanceLine(line: IncomeSplitApplicationLine): boolean {
  return line.destinationKind === 'free-balance' || (line.destinationKind === undefined && line.destination === 'Saldo livre');
}

/** Quanto da divisão foi para o Saldo livre e para caixinhas; null no registro antigo, sem detalhe. */
export function applicationSplitCents(
  application: IncomeSplitApplication,
): { freeBalanceCents: number; cashBoxCents: number } | null {
  if (!application.lines || application.lines.length === 0) {
    return null;
  }
  let freeBalanceCents = 0;
  let cashBoxCents = 0;
  for (const line of application.lines) {
    if (isFreeBalanceLine(line)) freeBalanceCents += line.amountCents;
    else cashBoxCents += line.amountCents;
  }
  return { freeBalanceCents, cashBoxCents };
}

/** Totais do relatório; a divisão Saldo livre × caixinhas considera só registros com detalhe. */
export function summarizeApplications(applications: readonly IncomeSplitApplication[]): IncomeReportSummary {
  let totalCents = 0;
  let freeBalanceCents = 0;
  let cashBoxCents = 0;
  let withoutDetailCount = 0;
  for (const application of applications) {
    totalCents += application.incomeCents;
    const parts = applicationSplitCents(application);
    if (!parts) withoutDetailCount += 1;
    freeBalanceCents += parts?.freeBalanceCents ?? 0;
    cashBoxCents += parts?.cashBoxCents ?? 0;
  }
  const detailed = freeBalanceCents + cashBoxCents;
  const freeBalancePercent = detailed > 0 ? Math.round((freeBalanceCents / detailed) * 100) : 0;
  const cashBoxPercent = detailed > 0 ? 100 - freeBalancePercent : 0;
  return { count: applications.length, totalCents, freeBalanceCents, cashBoxCents, freeBalancePercent, cashBoxPercent, withoutDetailCount };
}
