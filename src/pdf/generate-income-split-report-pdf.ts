import { PDFDocument, StandardFonts, type PDFFont, type PDFPage } from 'pdf-lib';
import type { IncomeSplitApplication } from '../domain/income-assistant/income-assistant-config';
import {
  applicationSplitCents,
  incomeSplitSummaryNote,
  type IncomeReportMonthGroup,
  type IncomeReportSummary,
} from '../domain/income-assistant/income-history';
import { formatMonthLong } from '../domain/income-assistant/income-month';
import {
  formatInstallmentDueDateRangeLabel,
  type InstallmentDueDateRange,
} from '../domain/installments/installment-due-date-range';
import { formatCentsAsBrl } from '../domain/money/brl-input';
import type { Settings } from '../domain/models/settings';
import { formatCalendarDateBr } from '../domain/pdf/format-calendar-date-br';
import { embedDataUrlImage } from './embed-data-url-image';
import { EXTRATO_PDF } from './extrato-pdf-colors';
import { drawAccentCapsule, drawRoundedRect, drawRoundedRectBorder } from './pdf-draw';
import { pdfSafeText } from './pdf-safe-text';

export interface IncomeSplitReportPdfInput {
  period: InstallmentDueDateRange;
  groups: readonly IncomeReportMonthGroup[];
  summary: IncomeReportSummary;
  goalNameOf: (application: IncomeSplitApplication) => string;
  settings: Pick<Settings, 'businessName' | 'logoDataUrl'>;
}

const CONTENT_INSET = 12;
const HEADER_HEIGHT = 74;
const ROW_HEIGHT = 24;
const TABLE_HEAD_HEIGHT = 20;
const BLOCK_PAD = 8;
const PILL_BLOCK = 34;
const BOTTOM_LIMIT = EXTRATO_PDF.margin + 32;
const MONEY_COL = 78;

type Brand = Awaited<ReturnType<typeof embedDataUrlImage>>;

interface State {
  pdfDoc: PDFDocument;
  page: PDFPage;
  y: number;
  font: PDFFont;
  fontBold: PDFFont;
  logo: Brand;
  input: IncomeSplitReportPdfInput;
}

interface TotalCard {
  label: string;
  value: string;
  hint: string;
  tone: 'primary' | 'paid' | 'pending';
}

function contentX(): number {
  return EXTRATO_PDF.margin + CONTENT_INSET;
}

function contentWidth(): number {
  return EXTRATO_PDF.pageWidth - EXTRATO_PDF.margin * 2 - CONTENT_INSET * 2;
}

function outerWidth(): number {
  return EXTRATO_PDF.pageWidth - EXTRATO_PDF.margin * 2;
}

function toneStyle(tone: TotalCard['tone']) {
  switch (tone) {
    case 'paid':
      return { text: EXTRATO_PDF.statusPaid, soft: EXTRATO_PDF.successSoft };
    case 'pending':
      return { text: EXTRATO_PDF.statusPending, soft: EXTRATO_PDF.statusPendingSoft };
    default:
      return { text: EXTRATO_PDF.primary, soft: EXTRATO_PDF.soft };
  }
}

function totalCards(summary: IncomeReportSummary): TotalCard[] {
  return [
    { label: 'Divisões', value: String(summary.count), hint: summary.count === 1 ? 'divisão no período' : 'divisões no período', tone: 'primary' },
    { label: 'Total dividido', value: formatCentsAsBrl(summary.totalCents), hint: 'renda dividida', tone: 'primary' },
    { label: 'No Saldo livre', value: formatCentsAsBrl(summary.freeBalanceCents), hint: `${summary.freeBalancePercent}% do detalhado`, tone: 'paid' },
    { label: 'Nas caixinhas', value: formatCentsAsBrl(summary.cashBoxCents), hint: `${summary.cashBoxPercent}% do detalhado`, tone: 'pending' },
  ];
}

export async function generateIncomeSplitReportPdf(input: IncomeSplitReportPdfInput): Promise<Uint8Array> {
  const pdfDoc = await PDFDocument.create();
  const state: State = {
    pdfDoc,
    page: pdfDoc.addPage([EXTRATO_PDF.pageWidth, EXTRATO_PDF.pageHeight]),
    y: 0,
    font: await pdfDoc.embedFont(StandardFonts.Helvetica),
    fontBold: await pdfDoc.embedFont(StandardFonts.HelveticaBold),
    logo: await embedDataUrlImage(pdfDoc, input.settings.logoDataUrl),
    input,
  };

  startPage(state);
  drawTotals(state);
  drawSummaryNote(state);

  if (input.groups.length === 0) {
    drawEmptyState(state);
  }
  for (const group of input.groups) {
    drawMonthGroup(state, group);
  }

  drawFooters(state);
  return pdfDoc.save();
}

function startPage(state: State) {
  drawPageHeader(state);
  state.y = EXTRATO_PDF.pageHeight - EXTRATO_PDF.margin - HEADER_HEIGHT - 20;
}

function newPage(state: State) {
  state.page = state.pdfDoc.addPage([EXTRATO_PDF.pageWidth, EXTRATO_PDF.pageHeight]);
  startPage(state);
}

function drawPageHeader(state: State) {
  const { page, font, fontBold, logo, input } = state;
  const barY = EXTRATO_PDF.pageHeight - EXTRATO_PDF.margin - HEADER_HEIGHT;
  const brand = input.settings.businessName?.trim() || 'In House Bank';

  drawRoundedRectBorder(page, EXTRATO_PDF.margin, barY, outerWidth(), HEADER_HEIGHT, 16, EXTRATO_PDF.soft, EXTRATO_PDF.border, 1);

  const logoSize = 38;
  const logoX = EXTRATO_PDF.margin + 16;
  const logoY = barY + (HEADER_HEIGHT - logoSize) / 2;
  if (logo) {
    page.drawImage(logo, { x: logoX, y: logoY, width: logoSize, height: logoSize });
  } else {
    page.drawCircle({ x: logoX + logoSize / 2, y: logoY + logoSize / 2, size: logoSize / 2, color: EXTRATO_PDF.primary });
    page.drawText('IH', { x: logoX + logoSize * 0.24, y: logoY + logoSize / 2 - 5, size: 12, font: fontBold, color: EXTRATO_PDF.white });
  }

  const textX = logoX + logoSize + 14;
  const maxWidth = outerWidth() - (textX - EXTRATO_PDF.margin) - 16;
  page.drawText(truncate(brand, fontBold, 9.5, maxWidth), { x: textX, y: barY + HEADER_HEIGHT - 20, size: 9.5, font: fontBold, color: EXTRATO_PDF.primary });
  page.drawText(truncate('Divisões', fontBold, 17, maxWidth), { x: textX, y: barY + HEADER_HEIGHT - 41, size: 17, font: fontBold, color: EXTRATO_PDF.text });
  page.drawText(truncate(`Período: ${formatInstallmentDueDateRangeLabel(input.period)}`, font, 9, maxWidth), {
    x: textX,
    y: barY + 12,
    size: 9,
    font,
    color: EXTRATO_PDF.muted,
  });
}

function drawTotals(state: State) {
  const cards = totalCards(state.input.summary);
  const gap = 8;
  const cardHeight = 52;
  const width = (outerWidth() - gap * (cards.length - 1)) / cards.length;
  const top = state.y;

  cards.forEach((item, index) => {
    drawTotalCard(state, item, EXTRATO_PDF.margin + index * (width + gap), top - cardHeight, width, cardHeight, index === 0);
  });
  state.y = top - cardHeight - 22;
}

function drawTotalCard(state: State, item: TotalCard, x: number, y: number, width: number, height: number, highlighted: boolean) {
  const { page, font, fontBold } = state;
  const style = toneStyle(item.tone);
  drawRoundedRectBorder(page, x, y, width, height, 12, highlighted ? style.soft : EXTRATO_PDF.white, EXTRATO_PDF.border, 1);
  drawRoundedRect(page, x + 10, y + 12, 3, height - 24, 1.5, style.text);

  const textX = x + 20;
  const maxWidth = width - 28;
  page.drawText(truncate(item.label, fontBold, 8, maxWidth), { x: textX, y: y + height - 17, size: 8, font: fontBold, color: EXTRATO_PDF.muted });
  page.drawText(truncate(item.value, fontBold, 13, maxWidth), { x: textX, y: y + height - 33, size: 13, font: fontBold, color: style.text });
  page.drawText(truncate(item.hint, font, 7.5, maxWidth), { x: textX, y: y + 8, size: 7.5, font, color: EXTRATO_PDF.label });
}

function drawSummaryNote(state: State) {
  const note = incomeSplitSummaryNote(state.input.summary.withoutDetailCount);
  if (!note) {
    return;
  }
  const words = pdfSafeText(note, state.font).split(' ');
  const lines: string[] = [];
  let current = '';
  for (const word of words) {
    const next = current ? `${current} ${word}` : word;
    if (state.font.widthOfTextAtSize(next, 8) > outerWidth() && current) {
      lines.push(current);
      current = word;
    } else {
      current = next;
    }
  }
  lines.push(current);
  for (const line of lines) {
    state.y -= 11;
    state.page.drawText(line, { x: EXTRATO_PDF.margin, y: state.y, size: 8, font: state.font, color: EXTRATO_PDF.muted });
  }
  state.y -= 6;
}

function monthLabel(group: IncomeReportMonthGroup): string {
  const long = formatMonthLong(group.month);
  return `${long.charAt(0).toUpperCase()}${long.slice(1)}`;
}

function drawMonthGroup(state: State, group: IncomeReportMonthGroup) {
  let remaining: readonly IncomeSplitApplication[] = group.applications;
  let first = true;

  while (remaining.length > 0) {
    const overhead = PILL_BLOCK + BLOCK_PAD + TABLE_HEAD_HEIGHT + BLOCK_PAD;
    const minRows = Math.min(remaining.length, 2);
    if (state.y - (overhead + minRows * ROW_HEIGHT) < BOTTOM_LIMIT) {
      newPage(state);
    }

    const capacity = Math.floor((state.y - BOTTOM_LIMIT - overhead) / ROW_HEIGHT);
    const take = Math.max(minRows, Math.min(remaining.length, capacity));
    const chunk = remaining.slice(0, take);
    remaining = remaining.slice(take);

    drawMonthPill(state, first ? monthLabel(group) : `${monthLabel(group)} (continuação)`);
    state.y -= PILL_BLOCK;

    const blockHeight = BLOCK_PAD + TABLE_HEAD_HEIGHT + chunk.length * ROW_HEIGHT + BLOCK_PAD;
    const blockBottom = state.y - blockHeight;
    drawRoundedRectBorder(state.page, EXTRATO_PDF.margin, blockBottom, outerWidth(), blockHeight, EXTRATO_PDF.contentRadius, EXTRATO_PDF.white, EXTRATO_PDF.border, 1);

    state.y -= BLOCK_PAD;
    drawTableHeader(state);
    state.y -= TABLE_HEAD_HEIGHT;
    chunk.forEach((application, index) => {
      drawRow(state, application, index % 2 === 1);
      state.y -= ROW_HEIGHT;
    });

    state.y = blockBottom - 14;
    first = false;
  }
}

function drawMonthPill(state: State, rawLabel: string) {
  const label = pdfSafeText(rawLabel, state.fontBold);
  const height = 18;
  const width = Math.min(state.fontBold.widthOfTextAtSize(label, 9) + 22, contentWidth());
  const top = state.y - 6;
  drawAccentCapsule(state.page, contentX(), top - height, width, height, EXTRATO_PDF.soft);
  state.page.drawText(label, { x: contentX() + 11, y: top - height + 5.5, size: 9, font: state.fontBold, color: EXTRATO_PDF.primary });
}

function columns() {
  const x = contentX();
  const width = contentWidth();
  const totalRight = x + width - 10;
  const cashBoxRight = totalRight - MONEY_COL - 8;
  const freeRight = cashBoxRight - MONEY_COL - 8;
  const nameX = x + 80;
  return { x, width, dateX: x + 10, nameX, totalRight, cashBoxRight, freeRight, nameWidth: freeRight - MONEY_COL - nameX - 8 };
}

function drawTableHeader(state: State) {
  const { page, fontBold } = state;
  const col = columns();
  const y = state.y;
  drawAccentCapsule(page, col.x, y - TABLE_HEAD_HEIGHT, col.width, TABLE_HEAD_HEIGHT, EXTRATO_PDF.primary);
  const textY = y - 13.5;
  const head = { size: 8.5, font: fontBold, color: EXTRATO_PDF.white };
  page.drawText('Data', { x: col.dateX, y: textY, ...head });
  page.drawText('Objetivo', { x: col.nameX, y: textY, ...head });
  for (const [label, right] of [['Saldo livre', col.freeRight], ['Caixinhas', col.cashBoxRight], ['Renda', col.totalRight]] as const) {
    page.drawText(label, { x: right - fontBold.widthOfTextAtSize(label, 8.5), y: textY, ...head });
  }
}

function drawRow(state: State, application: IncomeSplitApplication, alternate: boolean) {
  const { page, font, fontBold } = state;
  const col = columns();
  const top = state.y;
  const parts = applicationSplitCents(application);

  if (alternate) {
    drawRoundedRect(page, col.x, top - ROW_HEIGHT + 2, col.width, ROW_HEIGHT - 2, EXTRATO_PDF.rowRadius, EXTRATO_PDF.rowAlt);
  }

  page.drawText(formatCalendarDateBr(application.appliedOn), { x: col.dateX, y: top - 15, size: 9, font, color: EXTRATO_PDF.muted });
  page.drawText(truncate(state.input.goalNameOf(application), font, 9, col.nameWidth), {
    x: col.nameX,
    y: top - 15,
    size: 9,
    font,
    color: EXTRATO_PDF.text,
  });

  const drawAmount = (text: string, right: number, bold: boolean, color: typeof EXTRATO_PDF.text) => {
    const usedFont = bold ? fontBold : font;
    page.drawText(text, { x: right - usedFont.widthOfTextAtSize(text, 9), y: top - 15, size: 9, font: usedFont, color });
  };
  drawAmount(parts ? formatCentsAsBrl(parts.freeBalanceCents) : '-', col.freeRight, false, EXTRATO_PDF.statusPaid);
  drawAmount(parts ? formatCentsAsBrl(parts.cashBoxCents) : '-', col.cashBoxRight, false, EXTRATO_PDF.statusPending);
  drawAmount(formatCentsAsBrl(application.incomeCents), col.totalRight, true, EXTRATO_PDF.text);
}

function drawEmptyState(state: State) {
  const height = 52;
  const y = state.y - height;
  drawRoundedRectBorder(state.page, EXTRATO_PDF.margin, y, outerWidth(), height, EXTRATO_PDF.contentRadius, EXTRATO_PDF.white, EXTRATO_PDF.border, 1);
  state.page.drawText('Nenhuma divisão no período.', { x: contentX(), y: y + height / 2 - 4, size: 11, font: state.font, color: EXTRATO_PDF.muted });
  state.y = y - 8;
}

function drawFooters(state: State) {
  const pages = state.pdfDoc.getPages();
  pages.forEach((page, index) => {
    page.drawText('In House Bank · extrato para conferência', { x: EXTRATO_PDF.margin, y: EXTRATO_PDF.margin - 8, size: 8, font: state.font, color: EXTRATO_PDF.muted });
    const label = `Página ${index + 1} de ${pages.length}`;
    page.drawText(label, {
      x: EXTRATO_PDF.pageWidth - EXTRATO_PDF.margin - state.font.widthOfTextAtSize(label, 8),
      y: EXTRATO_PDF.margin - 8,
      size: 8,
      font: state.font,
      color: EXTRATO_PDF.muted,
    });
  });
}

function truncate(rawText: string, font: PDFFont, size: number, maxWidth: number): string {
  const text = pdfSafeText(rawText, font);
  if (font.widthOfTextAtSize(text, size) <= maxWidth) {
    return text;
  }
  let trimmed = text;
  while (trimmed.length > 3 && font.widthOfTextAtSize(`${trimmed}…`, size) > maxWidth) {
    trimmed = trimmed.slice(0, -1);
  }
  return `${trimmed}…`;
}
