import { describe, expect, it, vi } from 'vitest';
import { createEmptySnapshot, type BankRepository } from '../repositories/bank-repository';
import { runBankMutationWithRecovery } from './bank-context-run';

describe('runBankMutationWithRecovery', () => {
  it('reloads the snapshot when the work fails after writing, then rethrows', async () => {
    const loaded = createEmptySnapshot();
    const http = { load: vi.fn().mockResolvedValue(loaded) } as unknown as BankRepository;
    const onRecovered = vi.fn();
    await expect(
      runBankMutationWithRecovery(createEmptySnapshot(), false, http, () => Promise.reject(new Error('x')), onRecovered),
    ).rejects.toThrow('x');
    expect(onRecovered).toHaveBeenCalledWith(loaded);
  });

  it('does not reload when the work succeeds path is separate (returns the new snapshot)', async () => {
    const loaded = createEmptySnapshot();
    const http = { load: vi.fn().mockResolvedValue(loaded) } as unknown as BankRepository;
    const result = await runBankMutationWithRecovery(createEmptySnapshot(), false, http, () => Promise.resolve(), vi.fn());
    expect(result).toBe(loaded);
  });
});
