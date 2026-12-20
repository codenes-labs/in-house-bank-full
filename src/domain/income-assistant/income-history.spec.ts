import { describe, expect, it } from 'vitest';
import {
  applicationLinesFromPlan,
  applicationSplitCents,
  filterApplicationsByPeriod,
  groupApplicationsByMonth,
  incomeSplitSummaryNote,
  monthDivisionOrder,
  recentApplications,
  splitVisibleApplications,
  summarizeApplications,
} from './income-history';
import type { IncomeSplitPlan } from './build-income-split-plan';
import type { IncomeSplitApplication } from './income-assistant-config';

function app(id: string, appliedOn: string): IncomeSplitApplication {
  return { id, month: appliedOn.slice(0, 7), incomeCents: 100_000, goalId: '50-30-20', appliedOn };
}

describe('recentApplications', () => {
  it('orders newest first by applied date, and by save order on ties', () => {
    const list = [app('a', '2026-10-05'), app('b', '2026-12-05'), app('c', '2026-12-05'), app('d', '2026-11-01')];
    expect(recentApplications(list).map((item) => item.id)).toEqual(['c', 'b', 'd', 'a']);
  });

  it('does not change the input', () => {
    const list = [app('a', '2026-10-05'), app('b', '2026-12-05')];
    recentApplications(list);
    expect(list.map((item) => item.id)).toEqual(['a', 'b']);
  });
});

describe('splitVisibleApplications', () => {
  const list = Array.from({ length: 8 }, (_, index) => app(`x${index}`, `2026-0${index + 1}-01`));

  it('shows 5 and reports how many are hidden', () => {
    const result = splitVisibleApplications(list, false);
    expect(result.visible).toHaveLength(5);
    expect(result.hiddenCount).toBe(3);
    expect(result.visible[0]?.id).toBe('x7');
  });

  it('shows all when expanded', () => {
    const result = splitVisibleApplications(list, true);
    expect(result.visible).toHaveLength(8);
    expect(result.hiddenCount).toBe(0);
  });
});

describe('applicationLinesFromPlan', () => {
  it('keeps name, amount and destination text of each non-zero slice', () => {
    const plan = {
      incomeCents: 450_000,
      lines: [
        { sliceId: 'essentials', name: 'Contas e Essenciais', percentBp: 5000, amountCents: 225_000, destination: { kind: 'free-balance' } },
        { sliceId: 'leisure', name: 'Lazer e Livre', percentBp: 3000, amountCents: 135_000, destination: { kind: 'cash-box', cashBoxId: 'b1', cashBoxName: 'Viagem 2026' } },
        { sliceId: 'zero', name: 'Zero', percentBp: 0, amountCents: 0, destination: { kind: 'missing' } },
      ],
    } as unknown as IncomeSplitPlan;
    expect(applicationLinesFromPlan(plan)).toEqual([
      { name: 'Contas e Essenciais', amountCents: 225_000, destination: 'Saldo livre', destinationKind: 'free-balance' },
      { name: 'Lazer e Livre', amountCents: 135_000, destination: 'Viagem 2026', destinationKind: 'cash-box', cashBoxId: 'b1' },
    ]);
  });
});

describe('relatório de divisões', () => {
  const lineFree = { name: 'Contas', amountCents: 50_000, destination: 'Saldo livre', destinationKind: 'free-balance' as const };
  const lineBox = { name: 'Lazer', amountCents: 30_000, destination: 'Viagem', destinationKind: 'cash-box' as const, cashBoxId: 'b1' };
  const withLines = (id: string, appliedOn: string, goalId = '50-30-20'): IncomeSplitApplication => ({
    ...app(id, appliedOn),
    goalId,
    incomeCents: 80_000,
    lines: [lineFree, lineBox],
  });

  it('filters by the applied date within the period, edges included, newest first', () => {
    const list = [withLines('a', '2026-03-01'), withLines('b', '2025-03-01'), withLines('c', '2026-03-31'), withLines('d', '2026-04-01')];
    expect(filterApplicationsByPeriod(list, { from: '2026-03-01', to: '2026-03-31' }).map((i) => i.id)).toEqual(['c', 'a']);
    expect(filterApplicationsByPeriod(list, { from: '2026-03-31', to: '2026-03-31' }).map((i) => i.id)).toEqual(['c']);
    expect(filterApplicationsByPeriod(list, { from: '2027-01-01', to: '2027-01-31' })).toEqual([]);
  });

  it('filters by the applied date, not by the income month', () => {
    const late: IncomeSplitApplication = { ...app('x', '2026-04-02'), month: '2026-03' };
    expect(filterApplicationsByPeriod([late], { from: '2026-03-01', to: '2026-03-31' })).toEqual([]);
    expect(filterApplicationsByPeriod([late], { from: '2026-04-01', to: '2026-04-30' })).toHaveLength(1);
  });

  it('groups by month of the applied date, newest first, with subtotal', () => {
    const list = [withLines('a', '2026-03-05'), withLines('b', '2026-04-02'), withLines('c', '2026-03-20')];
    const groups = groupApplicationsByMonth(recentApplications(list));
    expect(groups.map((g) => g.month)).toEqual(['2026-04', '2026-03']);
    expect(groups[1]?.applications.map((i) => i.id)).toEqual(['c', 'a']);
    expect(groups[1]?.totalCents).toBe(160_000);
  });

  it('keeps the save order on same-day ties through filter + grouping', () => {
    const list = [withLines('primeira-salva', '2026-03-10'), withLines('segunda-salva', '2026-03-10'), withLines('antes', '2026-03-02')];
    const filtered = filterApplicationsByPeriod(list, { from: '2026-03-01', to: '2026-03-31' });
    const groups = groupApplicationsByMonth(filtered);
    expect(groups[0]?.applications.map((i) => i.id)).toEqual(['segunda-salva', 'primeira-salva', 'antes']);
  });

  it('numbers divisions over the whole month, independent of the period', () => {
    const list = [withLines('a', '2026-02-05'), withLines('b', '2026-02-12'), withLines('c', '2026-02-20'), withLines('d', '2026-01-07'), withLines('e', '2026-02-20')];
    const pick = (id: string) => monthDivisionOrder(list, list.find((i) => i.id === id)!);
    expect(pick('a')).toBe(1);
    expect(pick('b')).toBe(2);
    expect(pick('c')).toBe(3);
    expect(pick('e')).toBe(4);
    expect(pick('d')).toBeNull();
  });

  it('explains legacy records outside the percentages', () => {
    expect(incomeSplitSummaryNote(0)).toBeNull();
    expect(incomeSplitSummaryNote(1)).toBe('1 registro antigo, sem detalhe, entra no total, mas não nos percentuais do Saldo livre e das caixinhas.');
    expect(incomeSplitSummaryNote(2)).toBe('2 registros antigos, sem detalhe, entram no total, mas não nos percentuais do Saldo livre e das caixinhas.');
  });

  it('sums totals and splits Saldo livre x caixinhas with percentages', () => {
    const summary = summarizeApplications([withLines('a', '2026-03-05'), withLines('b', '2026-04-02')]);
    expect(summary).toMatchObject({ count: 2, totalCents: 160_000, freeBalanceCents: 100_000, cashBoxCents: 60_000, freeBalancePercent: 63, cashBoxPercent: 37, withoutDetailCount: 0 });
  });

  it('counts legacy lines by destination text and ignores records without lines in the split', () => {
    const legacy: IncomeSplitApplication = {
      ...app('l', '2026-02-01'),
      lines: [{ name: 'X', amountCents: 40_000, destination: 'Saldo livre' }, { name: 'Y', amountCents: 10_000, destination: 'Reserva' }],
    };
    const summary = summarizeApplications([legacy, app('old', '2026-01-01')]);
    expect(summary.count).toBe(2);
    expect(summary.totalCents).toBe(200_000);
    expect(summary.withoutDetailCount).toBe(1);
    expect(summary.freeBalanceCents).toBe(40_000);
    expect(summary.cashBoxCents).toBe(10_000);
  });

  it('splits one application into Saldo livre and caixinhas, null without detail', () => {
    expect(applicationSplitCents(withLines('a', '2026-03-05'))).toEqual({ freeBalanceCents: 50_000, cashBoxCents: 30_000 });
    expect(applicationSplitCents(app('old', '2026-01-01'))).toBeNull();
  });

  it('returns zero percentages when nothing is detailed', () => {
    expect(summarizeApplications([])).toEqual({ count: 0, totalCents: 0, freeBalanceCents: 0, cashBoxCents: 0, freeBalancePercent: 0, cashBoxPercent: 0, withoutDetailCount: 0 });
  });
});
