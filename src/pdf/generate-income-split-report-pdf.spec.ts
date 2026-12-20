import { PDFDocument } from 'pdf-lib';
import { describe, expect, it } from 'vitest';
import type { IncomeSplitApplication } from '../domain/income-assistant/income-assistant-config';
import { groupApplicationsByMonth, summarizeApplications } from '../domain/income-assistant/income-history';
import { generateIncomeSplitReportPdf } from './generate-income-split-report-pdf';

function makeApplications(count: number, goalLabel = 'Equilibrado (50/30/20)'): IncomeSplitApplication[] {
  return Array.from({ length: count }, (_, index) => ({
    id: `a${index}`,
    month: '2026-12',
    incomeCents: 300_000,
    goalId: '50-30-20',
    goalLabel,
    appliedOn: `2026-12-${String((index % 27) + 1).padStart(2, '0')}`,
    lines: [
      { name: 'Essenciais', amountCents: 150_000, destination: 'Saldo livre', destinationKind: 'free-balance' as const },
      { name: 'Reserva', amountCents: 150_000, destination: 'Reserva', destinationKind: 'cash-box' as const, cashBoxId: 'b1' },
    ],
  }));
}

async function build(applications: IncomeSplitApplication[]) {
  return generateIncomeSplitReportPdf({
    period: { from: '2026-12-01', to: '2026-12-31' },
    groups: groupApplicationsByMonth(applications),
    summary: summarizeApplications(applications),
    goalNameOf: (application) => application.goalLabel ?? 'Objetivo',
    settings: { businessName: 'Demo In House Bank' },
  });
}

describe('generateIncomeSplitReportPdf', () => {
  it('gera PDF válido', async () => {
    const bytes = await build(makeApplications(5));
    expect(String.fromCharCode(...bytes.slice(0, 4))).toBe('%PDF');
  });

  it('quebra em várias páginas quando há muitas divisões', async () => {
    const bytes = await build(makeApplications(80));
    expect((await PDFDocument.load(bytes)).getPageCount()).toBeGreaterThan(1);
  });

  it('gera PDF sem divisões', async () => {
    const bytes = await build([]);
    expect(String.fromCharCode(...bytes.slice(0, 4))).toBe('%PDF');
  });

  it('aceita registro antigo sem detalhe', async () => {
    const [first] = makeApplications(1);
    const { lines: _lines, ...legacy } = first!;
    const bytes = await build([legacy]);
    expect(String.fromCharCode(...bytes.slice(0, 4))).toBe('%PDF');
  });

  it('não falha com emoji e texto não latino no objetivo', async () => {
    const bytes = await build(makeApplications(3, 'Plano 🎁 日本語 ñ\nlinha 2'));
    expect(String.fromCharCode(...bytes.slice(0, 4))).toBe('%PDF');
  });
});
