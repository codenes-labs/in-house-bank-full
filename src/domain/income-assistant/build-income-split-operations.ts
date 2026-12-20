import { applyCashBoxMovement } from '../cash-boxes/apply-cash-box-movement';
import { CashBoxMovementType } from '../enums/cash-box-movement-type';
import type { CashBox } from '../models/cash-box';
import type { CashBoxMovement } from '../models/cash-box-movement';
import type { FreeBalanceDeposit } from '../models/free-balance-deposit';
import type { CalendarDate } from '../models/calendar-date';
import type { IncomeSplitPlan } from './build-income-split-plan';

export interface IncomeSplitCashBoxOperation {
  /** Caixinha já com o saldo novo, pronta para `saveCashBox`. */
  cashBox: CashBox;
  movement: CashBoxMovement;
}

export interface IncomeSplitOperations {
  freeBalanceDeposit: FreeBalanceDeposit | null;
  cashBoxOperations: IncomeSplitCashBoxOperation[];
}

export interface BuildIncomeSplitOperationsInput {
  cashBoxes: readonly CashBox[];
  /** `YYYY-MM` da renda. */
  month: string;
  date: CalendarDate;
  recordedAt: string;
  createId: () => string;
}

/** `2026-12` -> `12/2026`. */
export function formatIncomeMonth(month: string): string {
  const [year, monthNumber] = month.split('-');
  return `${monthNumber}/${year}`;
}

export function incomeSplitNote(month: string, sliceName: string): string {
  return `Renda de ${formatIncomeMonth(month)}, ${sliceName}`;
}

/**
 * Transforma o plano confirmado em lançamentos do app: uma entrada no Saldo livre e um aporte por
 * caixinha. Usa as mesmas regras de saldo e limite das telas de caixinha (`applyCashBoxMovement`).
 */
export function buildIncomeSplitOperations(
  plan: IncomeSplitPlan,
  input: BuildIncomeSplitOperationsInput,
): IncomeSplitOperations {
  if (!plan.canConfirm) {
    throw new Error('Plano com pendências: configure as caixinhas antes de confirmar.');
  }

  let freeBalanceDeposit: FreeBalanceDeposit | null = null;
  const cashBoxOperations: IncomeSplitCashBoxOperation[] = [];
  const latestBoxes = new Map(input.cashBoxes.map((cashBox) => [cashBox.id, cashBox]));

  for (const line of plan.lines) {
    if (line.amountCents <= 0) {
      continue;
    }
    const note = incomeSplitNote(input.month, line.name);
    if (line.destination.kind === 'free-balance') {
      freeBalanceDeposit = {
        id: input.createId(),
        amountCents: line.amountCents,
        date: input.date,
        note,
        recordedAt: input.recordedAt,
      };
      continue;
    }
    if (line.destination.kind !== 'cash-box') {
      throw new Error('Fatia sem destino.');
    }
    const current = latestBoxes.get(line.destination.cashBoxId);
    if (!current) {
      throw new Error('Caixinha não encontrada.');
    }
    const movement: CashBoxMovement = {
      id: input.createId(),
      cashBoxId: current.id,
      type: CashBoxMovementType.Deposit,
      amountCents: line.amountCents,
      date: input.date,
      note,
      recordedAt: input.recordedAt,
    };
    const result = applyCashBoxMovement(current, movement);
    if (!result.ok) {
      throw new Error('A caixinha não aceita este aporte.');
    }
    const updated = { ...current, balanceCents: result.balanceCents };
    latestBoxes.set(updated.id, updated);
    cashBoxOperations.push({ cashBox: updated, movement });
  }

  return { freeBalanceDeposit, cashBoxOperations };
}
