import { describe, expect, it } from 'vitest';
import { applyCashBoxMovement } from '../cash-boxes/apply-cash-box-movement';
import { CashBoxMovementType } from '../enums/cash-box-movement-type';
import type { CashBox } from '../models/cash-box';
import { buildIncomeSplitOperations } from './build-income-split-operations';
import { buildIncomeSplitPlan } from './build-income-split-plan';
import { createEmptyIncomeAssistantConfig } from './income-assistant-config';
import { resolveIncomeSplitGoals } from './income-split-goals';

const LEISURE_BOX: CashBox = { id: 'box-leisure', name: 'Lazer', institution: 'B', cdiPercent: 100, balanceCents: 5_000 };
const TURBO_BOX: CashBox = { id: 'box-turbo', name: 'Turbo', institution: 'B', cdiPercent: 100, balanceCents: 0 };

function planFor(incomeCents: number, destinations: Record<string, string>, boxes: CashBox[]) {
  const goal = resolveIncomeSplitGoals(createEmptyIncomeAssistantConfig())[0]!;
  return buildIncomeSplitPlan({ incomeCents, goal, destinations, cashBoxes: boxes });
}

let counter = 0;
const ids = () => `id-${++counter}`;

describe('buildIncomeSplitOperations', () => {
  it('creates a free-balance deposit and one deposit per box, with date and origin note', () => {
    counter = 0;
    const boxes = [LEISURE_BOX, TURBO_BOX];
    const plan = planFor(450_000, { leisure: 'box-leisure', savings: 'box-turbo' }, boxes);

    const operations = buildIncomeSplitOperations(plan, {
      cashBoxes: boxes,
      month: '2026-12',
      date: '2026-12-05',
      recordedAt: '2026-12-05T10:00:00.000Z',
      createId: ids,
    });

    expect(operations.freeBalanceDeposit).toEqual({
      id: 'id-1',
      amountCents: 225_000,
      date: '2026-12-05',
      note: 'Renda de 12/2026, Contas e Essenciais',
      recordedAt: '2026-12-05T10:00:00.000Z',
    });
    expect(operations.cashBoxOperations).toHaveLength(2);
    expect(operations.cashBoxOperations[0]?.movement).toMatchObject({
      cashBoxId: 'box-leisure',
      type: CashBoxMovementType.Deposit,
      amountCents: 135_000,
      date: '2026-12-05',
      note: 'Renda de 12/2026, Lazer e Livre',
    });
    expect(operations.cashBoxOperations[0]?.cashBox.balanceCents).toBe(140_000);
    expect(operations.cashBoxOperations[1]?.cashBox.balanceCents).toBe(90_000);
  });

  it('accumulates the balance when two slices go to the same box', () => {
    counter = 0;
    const boxes = [TURBO_BOX];
    const plan = planFor(450_000, { leisure: 'box-turbo', savings: 'box-turbo' }, boxes);
    const operations = buildIncomeSplitOperations(plan, {
      cashBoxes: boxes,
      month: '2026-12',
      date: '2026-12-05',
      recordedAt: 'x',
      createId: ids,
    });

    expect(operations.cashBoxOperations.map((item) => item.cashBox.balanceCents)).toEqual([135_000, 225_000]);
    // every movement is accepted by the existing box rule
    let box = TURBO_BOX;
    for (const item of operations.cashBoxOperations) {
      const result = applyCashBoxMovement(box, item.movement);
      expect(result.ok).toBe(true);
      if (result.ok) {
        box = { ...box, balanceCents: result.balanceCents };
      }
    }
    expect(box.balanceCents).toBe(225_000);
  });

  it('the sum of every created entry equals the income', () => {
    counter = 0;
    const boxes = [LEISURE_BOX, TURBO_BOX];
    const plan = planFor(123_457, { leisure: 'box-leisure', savings: 'box-turbo' }, boxes);
    const operations = buildIncomeSplitOperations(plan, {
      cashBoxes: boxes,
      month: '2026-12',
      date: '2026-12-05',
      recordedAt: 'x',
      createId: ids,
    });
    const total =
      (operations.freeBalanceDeposit?.amountCents ?? 0) +
      operations.cashBoxOperations.reduce((sum, item) => sum + item.movement.amountCents, 0);
    expect(total).toBe(123_457);
  });

  it('skips zero-cent slices', () => {
    counter = 0;
    const plan = planFor(3, {}, []);
    const operations = buildIncomeSplitOperations(plan, {
      cashBoxes: [],
      month: '2026-12',
      date: '2026-12-05',
      recordedAt: 'x',
      createId: ids,
    });
    expect(operations.freeBalanceDeposit?.amountCents).toBe(3);
    expect(operations.cashBoxOperations).toEqual([]);
  });

  it('refuses to build operations from a blocked plan', () => {
    const plan = planFor(450_000, {}, [LEISURE_BOX]);
    expect(() =>
      buildIncomeSplitOperations(plan, {
        cashBoxes: [LEISURE_BOX],
        month: '2026-12',
        date: '2026-12-05',
        recordedAt: 'x',
        createId: ids,
      }),
    ).toThrow();
  });
});
