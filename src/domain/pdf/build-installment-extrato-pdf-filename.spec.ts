import { describe, expect, it } from 'vitest';
import { InstallmentExtratoStatusFilter } from '../installments/filter-installment-extrato';
import { buildInstallmentExtratoPdfFilename } from './build-installment-extrato-pdf-filename';

const range = { from: '2026-12-01', to: '2026-12-31' };

describe('buildInstallmentExtratoPdfFilename', () => {
  it.each([
    [InstallmentExtratoStatusFilter.All, 'extrato-parcelamento-todos-2026-12-01_2026-12-31.pdf'],
    [InstallmentExtratoStatusFilter.Pending, 'extrato-parcelamento-pendentes-2026-12-01_2026-12-31.pdf'],
    [InstallmentExtratoStatusFilter.Paid, 'extrato-parcelamento-quitados-2026-12-01_2026-12-31.pdf'],
    [InstallmentExtratoStatusFilter.Overdue, 'extrato-parcelamento-atrasados-2026-12-01_2026-12-31.pdf'],
  ])('inclui o status %s no nome', (filter, expected) => {
    expect(buildInstallmentExtratoPdfFilename(range, filter)).toBe(expected);
  });
});
