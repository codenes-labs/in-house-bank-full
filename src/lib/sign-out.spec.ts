import { describe, expect, it, vi } from 'vitest';
import { signOutBestEffort } from './sign-out';

describe('signOutBestEffort: sair limpa o aparelho mesmo sem rede', () => {
  it('rede ok: limpa o login local e avisa o servidor', async () => {
    const clear = vi.fn();
    const request = vi.fn(async () => new Response('{}', { status: 200 }));
    await signOutBestEffort({ request, clear });
    expect(clear).toHaveBeenCalledTimes(1);
    expect(request).toHaveBeenCalledTimes(1);
  });

  it('fetch rejeitado (sem rede): limpa o login local e não lança erro', async () => {
    const clear = vi.fn();
    const request = vi.fn(() => Promise.reject(new TypeError('Failed to fetch')));
    await expect(signOutBestEffort({ request, clear })).resolves.toBeUndefined();
    expect(clear).toHaveBeenCalledTimes(1);
  });

  it('resposta 5xx: limpa o login local', async () => {
    const clear = vi.fn();
    const request = vi.fn(async () => new Response('x', { status: 503 }));
    await expect(signOutBestEffort({ request, clear })).resolves.toBeUndefined();
    expect(clear).toHaveBeenCalledTimes(1);
  });

  it('monta o pedido com o token e limpa sem esperar a resposta do servidor', async () => {
    const order: string[] = [];
    const request = vi.fn(() => {
      order.push('request');
      return new Promise<Response>((resolve) =>
        setTimeout(() => {
          order.push('response');
          resolve(new Response('{}'));
        }, 10),
      );
    });
    await signOutBestEffort({ request, clear: () => order.push('clear') });
    expect(order).toEqual(['request', 'clear', 'response']);
  });

  it('servidor que não responde: termina no tempo limite', async () => {
    vi.useFakeTimers();
    try {
      const clear = vi.fn();
      const request = vi.fn(() => new Promise<Response>(() => undefined));
      let done = false;
      const pending = signOutBestEffort({ request, clear, timeoutMs: 2000 }).then(() => {
        done = true;
      });
      expect(clear).toHaveBeenCalledTimes(1);
      await vi.advanceTimersByTimeAsync(1999);
      expect(done).toBe(false);
      await vi.advanceTimersByTimeAsync(2);
      await pending;
      expect(done).toBe(true);
    } finally {
      vi.useRealTimers();
    }
  });
});
