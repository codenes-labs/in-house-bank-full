import { describe, expect, it } from 'vitest';
import { formatPercentBp, parsePercentBp } from './percent-bp';

describe('percent in basis points', () => {
  it('formats with a comma and drops useless decimals', () => {
    expect(formatPercentBp(5000)).toBe('50%');
    expect(formatPercentBp(3333)).toBe('33,33%');
    expect(formatPercentBp(1250)).toBe('12,5%');
    expect(formatPercentBp(0)).toBe('0%');
  });

  it('parses user text with comma or dot, up to two decimals', () => {
    expect(parsePercentBp('50')).toBe(5000);
    expect(parsePercentBp('33,33')).toBe(3333);
    expect(parsePercentBp(' 12.5 ')).toBe(1250);
    expect(parsePercentBp('100%')).toBe(10000);
  });

  it('rejects invalid text, negatives, more than 2 decimals and values above 100', () => {
    for (const raw of ['', 'abc', '-5', '12,345', '100,01', '1e2']) {
      expect(parsePercentBp(raw)).toBeNull();
    }
  });
});
