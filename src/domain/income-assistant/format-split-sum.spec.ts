import { describe, expect, it } from 'vitest';
import { formatSplitSumMessage } from './format-split-sum';

describe('formatSplitSumMessage', () => {
  it('uses comma and guides to 100%', () => {
    expect(formatSplitSumMessage(100).tone).toBe('ok');
    expect(formatSplitSumMessage(83.33).text).toBe('Soma: 83,33%. Faltam 16,67% para fechar 100%.');
    expect(formatSplitSumMessage(110).text).toBe('Soma: 110%. Reduza 10% para fechar 100%.');
  });
});
