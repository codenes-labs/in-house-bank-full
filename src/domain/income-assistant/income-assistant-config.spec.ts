import { describe, expect, it } from 'vitest';
import {
  appendIncomeApplication,
  createEmptyIncomeAssistantConfig,
  findIncomeApplicationStatus,
  MAX_STORED_INCOME_APPLICATIONS,
  parseIncomeAssistantConfig,
} from './income-assistant-config';
import { resolveIncomeSplitGoals } from './income-split-goals';

describe('parseIncomeAssistantConfig', () => {
  it('returns an empty config for missing or invalid input', () => {
    for (const raw of [undefined, null, 'x', 12, [], {}]) {
      expect(parseIncomeAssistantConfig(raw)).toEqual(createEmptyIncomeAssistantConfig());
    }
  });

  it('keeps valid destinations and drops malformed ones', () => {
    const config = parseIncomeAssistantConfig({
      destinations: {
        '50-30-20': { leisure: 'box-1', savings: 42, essentials: 'box-9' },
        'unknown-goal': { leisure: 'box-1' },
        custom: 'oops',
      },
    });

    // essentials is never configurable; unknown goals and non-string ids are dropped
    expect(config.destinations).toEqual({ '50-30-20': { leisure: 'box-1' } });
  });

  it('keeps a valid custom goal and rejects an invalid one', () => {
    const valid = parseIncomeAssistantConfig({
      customGoal: {
        name: 'Meu mês',
        slices: [
          { id: 'essentials', name: 'Contas e Essenciais', percentBp: 6000, essentials: true },
          { id: 'custom-1', name: 'Viagem', percentBp: 4000, essentials: false },
        ],
      },
      destinations: { custom: { 'custom-1': 'box-1' } },
    });
    expect(valid.customGoal?.name).toBe('Meu mês');
    expect(valid.destinations['custom']).toEqual({ 'custom-1': 'box-1' });

    const invalid = parseIncomeAssistantConfig({
      customGoal: {
        name: 'Quebrado',
        slices: [
          { id: 'essentials', name: 'Contas e Essenciais', percentBp: 6000, essentials: true },
          { id: 'custom-1', name: 'Viagem', percentBp: 3000, essentials: false },
        ],
      },
    });
    expect(invalid.customGoal).toBeUndefined();
  });

  it('keeps well-formed applications and caps the stored history', () => {
    const applications = Array.from({ length: MAX_STORED_INCOME_APPLICATIONS + 5 }, (_, index) => ({
      id: `app-${index}`,
      month: '2026-12',
      incomeCents: 100_000 + index,
      goalId: '50-30-20',
      appliedOn: '2026-12-05',
    }));
    const config = parseIncomeAssistantConfig({
      applications: [...applications, { id: 1, month: 'bad' }],
    });

    expect(config.applications).toHaveLength(MAX_STORED_INCOME_APPLICATIONS);
    expect(config.applications.at(-1)?.id).toBe(`app-${MAX_STORED_INCOME_APPLICATIONS + 4}`);
  });
});

describe('application lines in the saved history', () => {
  it('keeps goalLabel and well-formed lines, and drops malformed lines', () => {
    const config = parseIncomeAssistantConfig({
      applications: [
        {
          id: 'a1',
          month: '2026-12',
          incomeCents: 450_000,
          goalId: '50-30-20',
          appliedOn: '2026-12-05',
          goalLabel: 'Equilibrado (50/30/20)',
          lines: [
            { name: 'Contas e Essenciais', amountCents: 225_000, destination: 'Saldo livre' },
            { name: 'x', amountCents: -1, destination: 'y' },
            { name: 3, amountCents: 1, destination: 'y' },
          ],
        },
        { id: 'a2', month: '2026-11', incomeCents: 1000, goalId: 'balanced', appliedOn: '2026-11-05' },
      ],
    });
    expect(config.applications[0]?.goalLabel).toBe('Equilibrado (50/30/20)');
    expect(config.applications[0]?.lines).toEqual([
      { name: 'Contas e Essenciais', amountCents: 225_000, destination: 'Saldo livre' },
    ]);
    expect(config.applications[1]?.lines).toBeUndefined();
    expect(config.applications[1]?.goalLabel).toBeUndefined();
  });

  it('keeps the destination kind and box id, and ignores invalid ones', () => {
    const config = parseIncomeAssistantConfig({
      applications: [
        {
          id: 'a1',
          month: '2026-12',
          incomeCents: 450_000,
          goalId: '50-30-20',
          appliedOn: '2026-12-05',
          lines: [
            { name: 'a', amountCents: 1, destination: 'Saldo livre', destinationKind: 'free-balance' },
            { name: 'b', amountCents: 2, destination: 'Viagem', destinationKind: 'cash-box', cashBoxId: 'box-1' },
            { name: 'c', amountCents: 3, destination: 'Viagem', destinationKind: 'cash-box' },
            { name: 'd', amountCents: 4, destination: 'Viagem', destinationKind: 'outro', cashBoxId: 7 },
          ],
        },
      ],
    });
    expect(config.applications[0]?.lines).toEqual([
      { name: 'a', amountCents: 1, destination: 'Saldo livre', destinationKind: 'free-balance' },
      { name: 'b', amountCents: 2, destination: 'Viagem', destinationKind: 'cash-box', cashBoxId: 'box-1' },
      { name: 'c', amountCents: 3, destination: 'Viagem' },
      { name: 'd', amountCents: 4, destination: 'Viagem' },
    ]);
  });
});

describe('findIncomeApplicationStatus', () => {
  const base = createEmptyIncomeAssistantConfig();
  const config = appendIncomeApplication(base, {
    id: 'a1',
    month: '2026-12',
    incomeCents: 450_000,
    goalId: '50-30-20',
    appliedOn: '2026-12-05',
  });

  it('reports none when the month was never applied', () => {
    expect(findIncomeApplicationStatus(config.applications, '2026-11', 450_000)).toEqual({ kind: 'none' });
  });

  it('reports same-income when the month and income match', () => {
    const status = findIncomeApplicationStatus(config.applications, '2026-12', 450_000);
    expect(status.kind).toBe('same-income');
  });

  it('reports other-income when only the month matches', () => {
    const status = findIncomeApplicationStatus(config.applications, '2026-12', 500_000);
    expect(status.kind).toBe('other-income');
  });
});

describe('resolveIncomeSplitGoals', () => {
  it('lists the three presets, in the landing order, and appends the custom goal', () => {
    const empty = resolveIncomeSplitGoals(createEmptyIncomeAssistantConfig());
    expect(empty.map((goal) => goal.id)).toEqual(['50-30-20', '50-20-30', '60-20-20']);
    expect(empty[1]?.slices.map((slice) => slice.percentBp)).toEqual([5000, 2000, 3000]);

    const withCustom = resolveIncomeSplitGoals({
      ...createEmptyIncomeAssistantConfig(),
      customGoal: {
        name: 'Meu mês',
        slices: [
          { id: 'essentials', name: 'Contas e Essenciais', percentBp: 7000, essentials: true },
          { id: 'custom-1', name: 'Viagem', percentBp: 3000, essentials: false },
        ],
      },
    });
    expect(withCustom.map((goal) => goal.id)).toEqual(['50-30-20', '50-20-30', '60-20-20', 'custom']);
  });
});
