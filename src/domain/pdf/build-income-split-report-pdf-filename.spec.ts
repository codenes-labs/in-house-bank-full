import { describe, expect, it } from 'vitest';
import { buildIncomeSplitReportPdfFilename } from './build-income-split-report-pdf-filename';

describe('buildIncomeSplitReportPdfFilename', () => {
  it('segue o padrão extrato-divisoes-{de}_{ate}.pdf', () => {
    expect(buildIncomeSplitReportPdfFilename({ from: '2026-12-01', to: '2026-12-31' })).toBe(
      'extrato-divisoes-2026-12-01_2026-12-31.pdf',
    );
  });
});
