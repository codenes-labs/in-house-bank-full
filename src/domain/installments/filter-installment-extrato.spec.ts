import { describe, expect, it } from 'vitest';
import { InstallmentPlanType } from '../enums/installment-plan-type';
import { InstallmentStatus } from '../enums/installment-status';
import type { InstallmentPlan } from '../models/installment-plan';
import type { InstallmentExtratoLine } from './build-installment-extrato';
import {
  countInstallmentPlansRegisteredInRange,
  filterInstallmentExtratoLines,
  groupInstallmentExtratoByStatusFilter,
  InstallmentExtratoStatusFilter,
  parseInstallmentExtratoStatusFilter,
} from './filter-installment-extrato';

function line(id: string, dueDate: string, status: InstallmentStatus, number = 1): InstallmentExtratoLine {
  return {
    id,
    dueDate,
    status,
    installmentNumber: number,
    amountCents: 10_00,
    borrowerName: 'Maria',
    planReference: 'REF',
    planId: 'p1',
  };
}

const lines = [
  line('paid', '2026-12-03', InstallmentStatus.Paid),
  line('pending', '2026-12-28', InstallmentStatus.Pending),
  line('overdue-new', '2026-12-10', InstallmentStatus.Overdue),
  line('overdue-old', '2026-12-02', InstallmentStatus.Overdue),
];

describe('filterInstallmentExtratoLines', () => {
  it('Todos keeps every line', () => {
    expect(filterInstallmentExtratoLines(lines, InstallmentExtratoStatusFilter.All)).toHaveLength(4);
  });

  it('Quitados returns only paid', () => {
    const result = filterInstallmentExtratoLines(lines, InstallmentExtratoStatusFilter.Paid);
    expect(result.map((item) => item.id)).toEqual(['paid']);
  });

  it('Atrasados returns only overdue', () => {
    const result = filterInstallmentExtratoLines(lines, InstallmentExtratoStatusFilter.Overdue);
    expect(result.map((item) => item.id).sort()).toEqual(['overdue-new', 'overdue-old']);
  });

  it('Pendentes includes overdue, with overdue first', () => {
    const result = filterInstallmentExtratoLines(lines, InstallmentExtratoStatusFilter.Pending);
    expect(result.map((item) => item.id)).toEqual(['overdue-new', 'overdue-old', 'pending']);
  });
});

describe('groupInstallmentExtratoByStatusFilter', () => {
  it('Pendentes puts an Atrasados group on top, then months', () => {
    const groups = groupInstallmentExtratoByStatusFilter(
      filterInstallmentExtratoLines(lines, InstallmentExtratoStatusFilter.Pending),
      InstallmentExtratoStatusFilter.Pending,
    );
    expect(groups.map((group) => group.label)).toEqual(['Atrasados', groups[1]?.label]);
    expect(groups[0]?.lines.map((item) => item.id)).toEqual(['overdue-new', 'overdue-old']);
    expect(groups[1]?.lines.map((item) => item.id)).toEqual(['pending']);
  });

  it('other filters only group by month', () => {
    const groups = groupInstallmentExtratoByStatusFilter(lines, InstallmentExtratoStatusFilter.All);
    expect(groups).toHaveLength(1);
    expect(groups[0]?.yearMonth).toBe('2026-12');
  });
});

describe('parseInstallmentExtratoStatusFilter', () => {
  it('falls back to Todos', () => {
    expect(parseInstallmentExtratoStatusFilter('x')).toBe(InstallmentExtratoStatusFilter.All);
    expect(parseInstallmentExtratoStatusFilter('PAID')).toBe(InstallmentExtratoStatusFilter.Paid);
  });
});

describe('countInstallmentPlansRegisteredInRange', () => {
  const base: InstallmentPlan = {
    id: 'a',
    type: InstallmentPlanType.Loan,
    reference: 'R',
    borrowerName: 'M',
    usedAmountCents: 1,
    returnAmountCents: 1,
    issueDate: '2026-12-05',
    firstDueDate: '2027-01-05',
    installmentsCount: 1,
    pixKey: 'k',
    beneficiary: 'b',
    institution: 'i',
    createdAt: '2026-12-05T00:00:00.000Z',
  };

  it('counts plans whose issue date falls in the range', () => {
    const plans = [base, { ...base, id: 'b', issueDate: '2026-11-30' }, { ...base, id: 'c', issueDate: '2026-12-31' }];
    expect(countInstallmentPlansRegisteredInRange(plans, { from: '2026-12-01', to: '2026-12-31' })).toBe(2);
  });
});
