import { describe, expect, it } from 'vitest';
import { InstallmentStatus } from '../enums/installment-status';
import type { InstallmentExtratoLine } from './build-installment-extrato';
import { InstallmentExtratoStatusFilter } from './filter-installment-extrato';
import { summarizeInstallmentExtrato } from './summarize-installment-extrato';

function line(id: string, status: InstallmentStatus, amountCents: number): InstallmentExtratoLine {
  return {
    id,
    dueDate: '2026-12-10',
    status,
    installmentNumber: 1,
    amountCents,
    borrowerName: 'Maria',
    planReference: 'REF',
    planId: 'p1',
  };
}

const lines = [
  line('a', InstallmentStatus.Paid, 100_00),
  line('b', InstallmentStatus.Paid, 50_00),
  line('c', InstallmentStatus.Pending, 200_00),
  line('d', InstallmentStatus.Overdue, 30_00),
];

describe('summarizeInstallmentExtrato', () => {
  it('Todos: total do período e subtotais recebido, pendente e em atraso com quantidade', () => {
    const summary = summarizeInstallmentExtrato(lines, InstallmentExtratoStatusFilter.All);
    expect(summary.headline).toEqual({ key: 'total', label: 'Total do período', count: 4, cents: 380_00 });
    expect(summary.breakdown).toEqual([
      { key: 'paid', label: 'Recebido', count: 2, cents: 150_00 },
      { key: 'pending', label: 'Pendente', count: 1, cents: 200_00 },
      { key: 'overdue', label: 'Em atraso', count: 1, cents: 30_00 },
    ]);
  });

  it('Todos: a soma dos subtotais é igual ao total', () => {
    const summary = summarizeInstallmentExtrato(lines, InstallmentExtratoStatusFilter.All);
    expect(summary.breakdown.reduce((sum, item) => sum + item.cents, 0)).toBe(summary.headline.cents);
  });

  it('Quitados: só o total recebido', () => {
    const summary = summarizeInstallmentExtrato(
      lines.filter((item) => item.status === InstallmentStatus.Paid),
      InstallmentExtratoStatusFilter.Paid,
    );
    expect(summary.headline).toEqual({ key: 'paid', label: 'Total recebido', count: 2, cents: 150_00 });
    expect(summary.breakdown).toEqual([]);
  });

  it('Pendentes: total pendente inclui atrasados, sem subtotais', () => {
    const summary = summarizeInstallmentExtrato(
      lines.filter((item) => item.status !== InstallmentStatus.Paid),
      InstallmentExtratoStatusFilter.Pending,
    );
    expect(summary.headline).toEqual({
      key: 'pending',
      label: 'Total pendente (inclui em atraso)',
      count: 2,
      cents: 230_00,
    });
    expect(summary.breakdown).toEqual([]);
  });

  it('Atrasados: só o total em atraso', () => {
    const summary = summarizeInstallmentExtrato(
      lines.filter((item) => item.status === InstallmentStatus.Overdue),
      InstallmentExtratoStatusFilter.Overdue,
    );
    expect(summary.headline).toEqual({ key: 'overdue', label: 'Total em atraso', count: 1, cents: 30_00 });
    expect(summary.breakdown).toEqual([]);
  });

  it('sem linhas devolve zeros', () => {
    const summary = summarizeInstallmentExtrato([], InstallmentExtratoStatusFilter.All);
    expect(summary.headline.cents).toBe(0);
    expect(summary.headline.count).toBe(0);
  });
});
