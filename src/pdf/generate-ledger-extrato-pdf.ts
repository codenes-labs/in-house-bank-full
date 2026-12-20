import { PDFDocument, StandardFonts, type PDFFont, type PDFPage } from 'pdf-lib';
import {
  formatInstallmentDueDateRangeLabel,
  type InstallmentDueDateRange,
} from '../domain/installments/installment-due-date-range';
import type {
  CashBoxExtratoSummary,
  CashBoxExtratoTotalItem,
} from '../domain/ledger/cash-box-extrato';
import type { LedgerLineMonthGroup } from '../domain/ledger/group-ledger-lines-by-month';
import { LedgerDirection } from '../domain/ledger/ledger-direction';
import type { LedgerLine } from '../domain/ledger/ledger-line';
import { formatCentsAsBrl } from '../domain/money/brl-input';
import type { Settings } from '../domain/models/settings';
import { formatCalendarDateBr } from '../domain/pdf/format-calendar-date-br';
import { embedDataUrlImage } from './embed-data-url-image';
import { EXTRATO_PDF } from './extrato-pdf-colors';
import { pdfSafeText } from './pdf-safe-text';
import { drawAccentCapsule, drawRoundedRect, drawRoundedRectBorder } from './pdf-draw';

export interface LedgerExtratoPdfInput {
  /** Título do documento (ex.: "Caixinha", "Saldo livre"). */
  title: string;
  period: InstallmentDueDateRange;
  /** Rótulo do filtro de tipo ativo (ex.: "Todos", "Entradas"). */
  typeFilterLabel: string;
  /** Trecho extra da linha do cabeçalho (ex.: "Caixinha: Todas"). */
  extraHeaderText?: string;
  /** Selos da coluna Tipo. */
  typeLabels: { in: string; out: string };
  /** Título da coluna de nome e o texto de cada linha. */
  nameColumnLabel: string;
  lineName: (line: LedgerLine) => string;
  groups: readonly LedgerLineMonthGroup[];
  summary: CashBoxExtratoSummary;
  settings: Pick<Settings, 'businessName' | 'logoDataUrl'>;
}

const CONTENT_INSET = 12;
const HEADER_HEIGHT = 74;
const ROW_HEIGHT = 24;
const TABLE_HEAD_HEIGHT = 20;
const BLOCK_PAD = 8;
const PILL_BLOCK = 34;
const BOTTOM_LIMIT = EXTRATO_PDF.margin + 32;
const BADGE_WIDTH = 64;
const AMOUNT_COL = 84;

type Brand = Awaited<ReturnType<typeof embedDataUrlImage>>;

interface State {
  pdfDoc: PDFDocument;
  page: PDFPage;
  y: number;
  font: PDFFont;
  fontBold: PDFFont;
  logo: Brand;
  input: LedgerExtratoPdfInput;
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

function typeStyle(state: State, direction: LedgerDirection) {
  const { typeLabels } = state.input;
  return direction === LedgerDirection.In
    ? { label: typeLabels.in, text: EXTRATO_PDF.statusPaid, soft: EXTRATO_PDF.successSoft }
    : { label: typeLabels.out, text: EXTRATO_PDF.statusPending, soft: EXTRATO_PDF.statusPendingSoft };
}

function totalStyle(key: CashBoxExtratoTotalItem['key']) {
  switch (key) {
    case 'in':
      return { text: EXTRATO_PDF.statusPaid, soft: EXTRATO_PDF.successSoft };
    case 'out':
      return { text: EXTRATO_PDF.statusPending, soft: EXTRATO_PDF.statusPendingSoft };
    default:
      return { text: EXTRATO_PDF.primary, soft: EXTRATO_PDF.soft };
  }
}

export async function generateLedgerExtratoPdf(input: LedgerExtratoPdfInput): Promise<Uint8Array> {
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
  page.drawText(truncate(input.title, fontBold, 17, maxWidth), { x: textX, y: barY + HEADER_HEIGHT - 41, size: 17, font: fontBold, color: EXTRATO_PDF.text });
  page.drawText(
    truncate(
      [
        `Período: ${formatInstallmentDueDateRangeLabel(input.period)}`,
        `Tipo: ${input.typeFilterLabel}`,
        ...(input.extraHeaderText ? [input.extraHeaderText] : []),
      ].join('  ·  '),
      font,
      9,
      maxWidth,
    ),
    { x: textX, y: barY + 12, size: 9, font, color: EXTRATO_PDF.muted },
  );
}

function drawTotals(state: State) {
  const cards = state.input.summary.cards;
  const gap = 8;
  const cardHeight = 52;
  const width = (outerWidth() - gap * (cards.length - 1)) / cards.length;
  const top = state.y;

  cards.forEach((item, index) => {
    const x = EXTRATO_PDF.margin + index * (width + gap);
    drawTotalCard(state, item, x, top - cardHeight, width, cardHeight);
  });
  state.y = top - cardHeight - 22;
}

function drawTotalCard(state: State, item: CashBoxExtratoTotalItem, x: number, y: number, width: number, height: number) {
  const { page, font, fontBold } = state;
  const style = totalStyle(item.key);
  drawRoundedRectBorder(page, x, y, width, height, 12, item.key === 'net' ? style.soft : EXTRATO_PDF.white, EXTRATO_PDF.border, 1);
  drawRoundedRect(page, x + 10, y + 12, 3, height - 24, 1.5, style.text);

  const textX = x + 20;
  const maxWidth = width - 28;
  page.drawText(truncate(item.label, fontBold, 8, maxWidth), {
    x: textX,
    y: y + height - 17,
    size: 8,
    font: fontBold,
    color: EXTRATO_PDF.muted,
  });
  page.drawText(truncate(formatCentsAsBrl(item.cents), fontBold, 13, maxWidth), {
    x: textX,
    y: y + height - 33,
    size: 13,
    font: fontBold,
    color: style.text,
  });
  page.drawText(`${item.count} ${item.count === 1 ? 'movimento' : 'movimentos'}`, {
    x: textX,
    y: y + 8,
    size: 7.5,
    font,
    color: EXTRATO_PDF.label,
  });
}

function drawMonthGroup(state: State, group: LedgerLineMonthGroup) {
  let remaining: readonly LedgerLine[] = group.lines;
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

    drawMonthPill(state, first ? group.label : `${group.label} (continuação)`);
    state.y -= PILL_BLOCK;

    const blockHeight = BLOCK_PAD + TABLE_HEAD_HEIGHT + chunk.length * ROW_HEIGHT + BLOCK_PAD;
    const blockBottom = state.y - blockHeight;
    drawRoundedRectBorder(state.page, EXTRATO_PDF.margin, blockBottom, outerWidth(), blockHeight, EXTRATO_PDF.contentRadius, EXTRATO_PDF.white, EXTRATO_PDF.border, 1);

    state.y -= BLOCK_PAD;
    drawTableHeader(state);
    state.y -= TABLE_HEAD_HEIGHT;
    chunk.forEach((line, index) => {
      drawRow(state, line, index % 2 === 1);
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
  state.page.drawText(label, {
    x: contentX() + 11,
    y: top - height + 5.5,
    size: 9,
    font: state.fontBold,
    color: EXTRATO_PDF.primary,
  });
}

function columns() {
  const x = contentX();
  const width = contentWidth();
  const amountRight = x + width - 10;
  const badgeX = amountRight - AMOUNT_COL - 10 - BADGE_WIDTH;
  const nameX = x + 80;
  return { x, width, dateX: x + 10, nameX, badgeX, amountRight, nameWidth: badgeX - nameX - 10 };
}

function drawTableHeader(state: State) {
  const { page, fontBold } = state;
  const col = columns();
  const y = state.y;
  drawAccentCapsule(page, col.x, y - TABLE_HEAD_HEIGHT, col.width, TABLE_HEAD_HEIGHT, EXTRATO_PDF.primary);
  const textY = y - 13.5;
  const head = { size: 8.5, font: fontBold, color: EXTRATO_PDF.white };
  page.drawText('Data', { x: col.dateX, y: textY, ...head });
  page.drawText(truncate(state.input.nameColumnLabel, fontBold, 8.5, 150), { x: col.nameX, y: textY, ...head });
  page.drawText('Tipo', { x: col.badgeX + (BADGE_WIDTH - fontBold.widthOfTextAtSize('Tipo', 8.5)) / 2, y: textY, ...head });
  page.drawText('Valor', { x: col.amountRight - fontBold.widthOfTextAtSize('Valor', 8.5), y: textY, ...head });
}

function drawRow(state: State, line: LedgerLine, alternate: boolean) {
  const { page, font, fontBold } = state;
  const col = columns();
  const top = state.y;
  const style = typeStyle(state, line.direction);

  if (alternate) {
    drawRoundedRect(page, col.x, top - ROW_HEIGHT + 2, col.width, ROW_HEIGHT - 2, EXTRATO_PDF.rowRadius, EXTRATO_PDF.rowAlt);
  }

  page.drawText(formatCalendarDateBr(line.date), { x: col.dateX, y: top - 15, size: 9, font, color: EXTRATO_PDF.muted });
  page.drawText(truncate(state.input.lineName(line), font, 9, col.nameWidth), {
    x: col.nameX,
    y: top - 15,
    size: 9,
    font,
    color: EXTRATO_PDF.text,
  });

  const badgeHeight = 14;
  const badgeY = top - 19;
  drawAccentCapsule(page, col.badgeX, badgeY, BADGE_WIDTH, badgeHeight, style.soft);
  const labelWidth = fontBold.widthOfTextAtSize(style.label, 8);
  page.drawText(style.label, {
    x: col.badgeX + (BADGE_WIDTH - labelWidth) / 2,
    y: badgeY + 4,
    size: 8,
    font: fontBold,
    color: style.text,
  });

  const amount = formatCentsAsBrl(line.amountCents);
  page.drawText(amount, {
    x: col.amountRight - fontBold.widthOfTextAtSize(amount, 9.5),
    y: top - 15,
    size: 9.5,
    font: fontBold,
    color: EXTRATO_PDF.text,
  });
}

function drawEmptyState(state: State) {
  const height = 52;
  const y = state.y - height;
  drawRoundedRectBorder(state.page, EXTRATO_PDF.margin, y, outerWidth(), height, EXTRATO_PDF.contentRadius, EXTRATO_PDF.white, EXTRATO_PDF.border, 1);
  state.page.drawText('Nenhum movimento no período.', {
    x: contentX(),
    y: y + height / 2 - 4,
    size: 11,
    font: state.font,
    color: EXTRATO_PDF.muted,
  });
  state.y = y - 8;
}

function drawFooters(state: State) {
  const pages = state.pdfDoc.getPages();
  pages.forEach((page, index) => {
    page.drawText('In House Bank · extrato para conferência', {
      x: EXTRATO_PDF.margin,
      y: EXTRATO_PDF.margin - 8,
      size: 8,
      font: state.font,
      color: EXTRATO_PDF.muted,
    });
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
