import { describe, expect, it } from 'vitest';
import type { BankRepository } from '../../repositories/bank-repository';
import type { CashBox } from '../models/cash-box';
import type { Settings } from '../models/settings';
import { applyIncomeSplitWrites, IncomeSplitWriteError } from './apply-income-split-writes';
import type { IncomeSplitOperations } from './build-income-split-operations';
import { createEmptyIncomeAssistantConfig } from './income-assistant-config';

function box(id: string): CashBox {
  return { id, name: id, institution: 'B', cdiPercent: 100, balanceCents: 100 };
}
const operations: IncomeSplitOperations = {
  freeBalanceDeposit: { id: 'd1', amountCents: 200, date: '2026-03-20' },
  cashBoxOperations: [1, 2].map((n) => ({
    cashBox: box(`box-${n}`),
    movement: { id: `m${n}`, cashBoxId: `box-${n}`, type: 'DEPOSIT', amountCents: 100, date: '2026-03-20' },
  })) as IncomeSplitOperations['cashBoxOperations'],
};
const settings = { freeBalanceCents: 1000 } as Settings;

function fakeRepo(failOn?: string) {
  const calls: string[] = [];
  const hit = (name: string) => {
    calls.push(name);
    if (name === failOn) {
      return Promise.reject(new Error('boom'));
    }
    return Promise.resolve();
  };
  const repo = {
    saveSettings: () => hit('settings'),
    saveFreeBalanceDeposit: () => hit('deposit'),
    saveCashBox: (cashBox: CashBox) => hit(`box:${cashBox.id}`),
    saveMovement: (movement: { id: string }) => hit(`mov:${movement.id}`),
  } as unknown as BankRepository;
  return { repo, calls };
}

describe('applyIncomeSplitWrites', () => {
  it('writes log first, then free balance, then each box', async () => {
    const { repo, calls } = fakeRepo();
    await applyIncomeSplitWrites(repo, settings, createEmptyIncomeAssistantConfig(), operations);
    expect(calls).toEqual(['settings', 'deposit', 'box:box-1', 'mov:m1', 'box:box-2', 'mov:m2']);
  });

  it('failure on the first write posts nothing', async () => {
    const { repo } = fakeRepo('settings');
    const error = await applyIncomeSplitWrites(repo, settings, createEmptyIncomeAssistantConfig(), operations).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(IncomeSplitWriteError);
    expect((error as IncomeSplitWriteError).partial).toBe(false);
  });

  it('failure on the 2nd operation is reported as partial with the posted count', async () => {
    const { repo, calls } = fakeRepo('box:box-2');
    const error = await applyIncomeSplitWrites(repo, settings, createEmptyIncomeAssistantConfig(), operations).catch((e: unknown) => e);
    expect(error).toBeInstanceOf(IncomeSplitWriteError);
    const writeError = error as IncomeSplitWriteError;
    expect(writeError.partial).toBe(true);
    expect(writeError.postedCount).toBe(2);
    expect(writeError.totalCount).toBe(3);
    expect(calls).not.toContain('mov:m2');
  });
});
