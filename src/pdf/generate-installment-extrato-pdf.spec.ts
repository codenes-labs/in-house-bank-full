import { PDFDocument } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import { InstallmentStatus } from '../domain/enums/installment-status';
import type { InstallmentExtratoLine } from '../domain/installments/build-installment-extrato';
import {
  filterInstallmentExtratoLines,
  groupInstallmentExtratoByStatusFilter,
  INSTALLMENT_EXTRATO_STATUS_FILTER_OPTIONS,
} from '../domain/installments/filter-installment-extrato';
import { summarizeInstallmentExtrato } from '../domain/installments/summarize-installment-extrato';
import { generateInstallmentExtratoPdf } from './generate-installment-extrato-pdf';

function makeLines(count: number): InstallmentExtratoLine[] {
  const statuses = [InstallmentStatus.Paid, InstallmentStatus.Pending, InstallmentStatus.Overdue];
  return Array.from({ length: count }, (_, index) => ({
    id: `i${index}`,
    dueDate: `2026-12-${String((index % 27) + 1).padStart(2, '0')}`,
    status: statuses[index % 3],
    installmentNumber: index + 1,
    amountCents: 100_00 + index * 1_00,
    borrowerName: `Cliente ${index}`,
    planReference: 'Ref. longa de teste',
    planId: 'p1',
  }));
}

async function build(lines: InstallmentExtratoLine[], filterIndex: number) {
  const option = INSTALLMENT_EXTRATO_STATUS_FILTER_OPTIONS[filterIndex];
  const visible = filterInstallmentExtratoLines(lines, option.value);
  return generateInstallmentExtratoPdf({
    period: { from: '2026-12-01', to: '2026-12-31' },
    statusFilterLabel: option.label,
    groups: groupInstallmentExtratoByStatusFilter(visible, option.value),
    summary: summarizeInstallmentExtrato(visible, option.value),
    settings: { businessName: 'Demo In House Bank' },
  });
}

describe('generateInstallmentExtratoPdf', () => {
  it.each(INSTALLMENT_EXTRATO_STATUS_FILTER_OPTIONS.map((option, index) => [option.label, index] as const))(
    'gera PDF válido com o filtro %s',
    async (_label, index) => {
      const bytes = await build(makeLines(9), index);
      expect(String.fromCharCode(...bytes.slice(0, 4))).toBe('%PDF');
      expect((await PDFDocument.load(bytes)).getPageCount()).toBeGreaterThanOrEqual(1);
    },
  );

  it('quebra em várias páginas quando há muitas parcelas', async () => {
    const bytes = await build(makeLines(80), 0);
    expect((await PDFDocument.load(bytes)).getPageCount()).toBeGreaterThan(1);
  });

  it('gera PDF sem parcelas', async () => {
    const bytes = await build([], 0);
    expect(String.fromCharCode(...bytes.slice(0, 4))).toBe('%PDF');
  });
});
