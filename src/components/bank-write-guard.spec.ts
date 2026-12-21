import { describe, expect, it, vi } from 'vitest';
import { BankNotLoadedError, guardBankWrites } from './bank-write-guard';

describe('guardBankWrites: nada é gravado com o snapshot vazio', () => {
  it('antes de carregar, recusa e não chama o gravador', async () => {
    const write = vi.fn(async () => undefined);
    const guarded = guardBankWrites(() => ({ ready: false, error: null }), write);
    await expect(guarded()).rejects.toBeInstanceOf(BankNotLoadedError);
    expect(write).not.toHaveBeenCalled();
  });

  it('com falha ao carregar, recusa (salvar sobrescreveria a conta com valores vazios)', async () => {
    const write = vi.fn(async () => undefined);
    const guarded = guardBankWrites(() => ({ ready: true, error: 'falha' }), write);
    await expect(guarded()).rejects.toBeInstanceOf(BankNotLoadedError);
    expect(write).not.toHaveBeenCalled();
  });

  it('carregado, repassa os argumentos e o resultado', async () => {
    const write = vi.fn(async (a: number, b: number) => a + b);
    const guarded = guardBankWrites(() => ({ ready: true, error: null }), write);
    await expect(guarded(2, 3)).resolves.toBe(5);
  });

  it('lê o estado na hora da chamada (snapshot que chega depois libera a gravação)', async () => {
    const state = { ready: false, error: null as string | null };
    const write = vi.fn(async () => undefined);
    const guarded = guardBankWrites(() => state, write);
    await expect(guarded()).rejects.toBeInstanceOf(BankNotLoadedError);
    state.ready = true;
    await expect(guarded()).resolves.toBeUndefined();
  });
});
