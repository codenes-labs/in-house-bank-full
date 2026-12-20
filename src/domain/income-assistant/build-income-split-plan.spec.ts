import { describe, expect, it } from 'vitest';
import type { CashBox } from '../models/cash-box';
import { buildIncomeSplitPlan } from './build-income-split-plan';
import { createEmptyIncomeAssistantConfig } from './income-assistant-config';
import { resolveIncomeSplitGoals } from './income-split-goals';

const LEISURE_BOX: CashBox = {
  id: 'box-leisure',
  name: 'Lazer',
  institution: 'Banco',
  cdiPercent: 100,
  balanceCents: 0,
};
const TURBO_BOX: CashBox = {
  id: 'box-turbo',
  name: 'Turbo',
  institution: 'Banco',
  cdiPercent: 100,
  balanceCents: 10_000,
  limitCents: 1_000_000,
};

function goal(id: string) {
  const found = resolveIncomeSplitGoals(createEmptyIncomeAssistantConfig()).find((item) => item.id === id);
  if (!found) {
    throw new Error(`goal ${id}`);
  }
  return found;
}

describe('buildIncomeSplitPlan', () => {
  it('splits R$ 4.500,00 in the balanced goal: 50% free balance, 30% and 20% in boxes', () => {
    const plan = buildIncomeSplitPlan({
      incomeCents: 450_000,
      goal: goal('50-30-20'),
      destinations: { leisure: 'box-leisure', savings: 'box-turbo' },
      cashBoxes: [LEISURE_BOX, TURBO_BOX],
    });

    expect(plan.canConfirm).toBe(true);
    expect(plan.blockers).toEqual([]);
    expect(plan.lines.map((line) => [line.sliceId, line.amountCents])).toEqual([
      ['essentials', 225_000],
      ['leisure', 135_000],
      ['savings', 90_000],
    ]);
    expect(plan.lines[0]?.destination).toEqual({ kind: 'free-balance' });
    expect(plan.lines[1]?.destination).toEqual({ kind: 'cash-box', cashBoxId: 'box-leisure', cashBoxName: 'Lazer' });
  });

  it('always sums exactly to the income, sending the cent remainder to essentials', () => {
    const plan = buildIncomeSplitPlan({
      incomeCents: 100_001,
      goal: goal('50-30-20'),
      destinations: { leisure: 'box-leisure', savings: 'box-turbo' },
      cashBoxes: [LEISURE_BOX, TURBO_BOX],
    });

    // 30% = 30000,3 -> 30000; 20% = 20000,2 -> 20000; essentials = rest
    expect(plan.lines.map((line) => line.amountCents)).toEqual([50_001, 30_000, 20_000]);
    expect(plan.lines.reduce((sum, line) => sum + line.amountCents, 0)).toBe(100_001);
  });

  it('blocks confirmation when a non-essential slice has no box and names the slice', () => {
    const plan = buildIncomeSplitPlan({
      incomeCents: 450_000,
      goal: goal('50-30-20'),
      destinations: { leisure: 'box-leisure' },
      cashBoxes: [LEISURE_BOX, TURBO_BOX],
    });

    expect(plan.canConfirm).toBe(false);
    expect(plan.blockers).toEqual([{ code: 'MISSING_DESTINATION', sliceId: 'savings', name: 'Caixinhas' }]);
    expect(plan.lines[2]?.destination).toEqual({ kind: 'missing' });
  });

  it('treats a destination pointing to a deleted box as missing', () => {
    const plan = buildIncomeSplitPlan({
      incomeCents: 450_000,
      goal: goal('50-30-20'),
      destinations: { leisure: 'box-leisure', savings: 'box-gone' },
      cashBoxes: [LEISURE_BOX],
    });

    expect(plan.blockers.map((blocker) => blocker.code)).toEqual(['MISSING_DESTINATION']);
  });

  it('blocks when the box limit would be exceeded, summing slices that share a box', () => {
    const smallBox: CashBox = { ...TURBO_BOX, balanceCents: 0, limitCents: 200_000 };
    const plan = buildIncomeSplitPlan({
      incomeCents: 450_000,
      goal: goal('50-30-20'),
      destinations: { leisure: 'box-turbo', savings: 'box-turbo' },
      cashBoxes: [smallBox],
    });

    expect(plan.canConfirm).toBe(false);
    expect(plan.blockers).toEqual([
      { code: 'LIMIT_EXCEEDED', cashBoxId: 'box-turbo', cashBoxName: 'Turbo', availableCents: 200_000 },
    ]);
  });

  it('rejects zero, negative and non-integer income', () => {
    for (const incomeCents of [0, -1, 10.5, Number.NaN]) {
      const plan = buildIncomeSplitPlan({
        incomeCents,
        goal: goal('50-30-20'),
        destinations: {},
        cashBoxes: [],
      });
      expect(plan.canConfirm).toBe(false);
      expect(plan.blockers[0]?.code).toBe('INVALID_INCOME');
    }
  });

  it('does not require a box for a slice that rounds to zero cents', () => {
    const plan = buildIncomeSplitPlan({
      incomeCents: 3,
      goal: goal('50-30-20'),
      destinations: {},
      cashBoxes: [],
    });

    expect(plan.lines.map((line) => line.amountCents)).toEqual([3, 0, 0]);
    expect(plan.canConfirm).toBe(true);
  });

  it('supports the other preset goals (50/20/30 and 60/20/20)', () => {
    const focus = buildIncomeSplitPlan({
      incomeCents: 450_000,
      goal: goal('50-20-30'),
      destinations: { leisure: 'box-leisure', savings: 'box-turbo' },
      cashBoxes: [LEISURE_BOX, TURBO_BOX],
    });
    expect(focus.lines.map((line) => line.amountCents)).toEqual([225_000, 90_000, 135_000]);

    const bills = buildIncomeSplitPlan({
      incomeCents: 450_000,
      goal: goal('60-20-20'),
      destinations: { leisure: 'box-leisure', savings: 'box-turbo' },
      cashBoxes: [LEISURE_BOX, TURBO_BOX],
    });
    expect(bills.lines.map((line) => line.amountCents)).toEqual([270_000, 90_000, 90_000]);
  });
});
