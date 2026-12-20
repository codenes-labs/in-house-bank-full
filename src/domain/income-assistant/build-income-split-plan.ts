import { availableDepositCents } from '../cash-boxes/suggest-cash-box-for-deposit';
import type { CashBox } from '../models/cash-box';
import type { IncomeSplitGoal } from './income-split-goals';
import { FULL_PERCENT_BP } from './percent-bp';

export type IncomeSplitDestination =
  | { kind: 'free-balance' }
  | { kind: 'cash-box'; cashBoxId: string; cashBoxName: string }
  | { kind: 'missing' };

export interface IncomeSplitPlanLine {
  sliceId: string;
  name: string;
  percentBp: number;
  amountCents: number;
  destination: IncomeSplitDestination;
}

export type IncomeSplitBlocker =
  | { code: 'INVALID_INCOME' }
  | { code: 'INVALID_GOAL' }
  | { code: 'MISSING_DESTINATION'; sliceId: string; name: string }
  | { code: 'LIMIT_EXCEEDED'; cashBoxId: string; cashBoxName: string; availableCents: number };

export interface IncomeSplitPlan {
  incomeCents: number;
  goalId: string;
  lines: IncomeSplitPlanLine[];
  blockers: IncomeSplitBlocker[];
  canConfirm: boolean;
}

export interface BuildIncomeSplitPlanInput {
  incomeCents: number;
  goal: IncomeSplitGoal;
  /** sliceId -> cashBoxId (só fatias que não são Essenciais). */
  destinations: Record<string, string>;
  cashBoxes: readonly CashBox[];
}

/**
 * Divide a renda em centavos inteiros: cada fatia comum é arredondada para baixo e o resto
 * fica em Contas e Essenciais, então a soma bate exatamente com a renda.
 */
export function buildIncomeSplitPlan(input: BuildIncomeSplitPlanInput): IncomeSplitPlan {
  const { incomeCents, goal, destinations, cashBoxes } = input;
  const empty = { incomeCents, goalId: goal.id, lines: [] as IncomeSplitPlanLine[], canConfirm: false };

  if (!Number.isInteger(incomeCents) || incomeCents <= 0) {
    return { ...empty, blockers: [{ code: 'INVALID_INCOME' }] };
  }

  const essentialsSlices = goal.slices.filter((slice) => slice.essentials);
  const totalBp = goal.slices.reduce((sum, slice) => sum + slice.percentBp, 0);
  if (essentialsSlices.length !== 1 || totalBp !== FULL_PERCENT_BP) {
    return { ...empty, blockers: [{ code: 'INVALID_GOAL' }] };
  }

  const amounts = new Map<string, number>();
  let othersTotal = 0;
  for (const slice of goal.slices) {
    if (!slice.essentials) {
      const amount = Math.floor((incomeCents * slice.percentBp) / FULL_PERCENT_BP);
      amounts.set(slice.id, amount);
      othersTotal += amount;
    }
  }
  const essentials = essentialsSlices[0]!;
  amounts.set(essentials.id, incomeCents - othersTotal);

  const blockers: IncomeSplitBlocker[] = [];
  const lines: IncomeSplitPlanLine[] = goal.slices.map((slice) => {
    const amountCents = amounts.get(slice.id) ?? 0;
    if (slice.essentials) {
      return {
        sliceId: slice.id,
        name: slice.name,
        percentBp: slice.percentBp,
        amountCents,
        destination: { kind: 'free-balance' },
      };
    }
    const cashBox = cashBoxes.find((item) => item.id === destinations[slice.id]);
    if (!cashBox) {
      if (amountCents > 0) {
        blockers.push({ code: 'MISSING_DESTINATION', sliceId: slice.id, name: slice.name });
      }
      return { sliceId: slice.id, name: slice.name, percentBp: slice.percentBp, amountCents, destination: { kind: 'missing' } };
    }
    return {
      sliceId: slice.id,
      name: slice.name,
      percentBp: slice.percentBp,
      amountCents,
      destination: { kind: 'cash-box', cashBoxId: cashBox.id, cashBoxName: cashBox.name },
    };
  });

  const totalsByBox = new Map<string, { name: string; total: number }>();
  for (const line of lines) {
    if (line.destination.kind === 'cash-box' && line.amountCents > 0) {
      const current = totalsByBox.get(line.destination.cashBoxId);
      totalsByBox.set(line.destination.cashBoxId, {
        name: line.destination.cashBoxName,
        total: (current?.total ?? 0) + line.amountCents,
      });
    }
  }
  for (const [cashBoxId, { name, total }] of totalsByBox) {
    const cashBox = cashBoxes.find((item) => item.id === cashBoxId);
    if (cashBox && total > availableDepositCents(cashBox)) {
      blockers.push({
        code: 'LIMIT_EXCEEDED',
        cashBoxId,
        cashBoxName: name,
        availableCents: availableDepositCents(cashBox),
      });
    }
  }

  return { incomeCents, goalId: goal.id, lines, blockers, canConfirm: blockers.length === 0 };
}
