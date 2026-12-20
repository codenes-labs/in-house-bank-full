import { describe, expect, it } from 'vitest';
import type { IncomeSplitCustomGoal } from './income-assistant-config';
import { validateCustomIncomeGoal } from './validate-custom-income-goal';

function goal(overrides: Partial<IncomeSplitCustomGoal> = {}): IncomeSplitCustomGoal {
  return {
    name: 'Meu mês',
    slices: [
      { id: 'essentials', name: 'Contas e Essenciais', percentBp: 6000, essentials: true },
      { id: 'custom-1', name: 'Viagem', percentBp: 4000, essentials: false },
    ],
    ...overrides,
  };
}

describe('validateCustomIncomeGoal', () => {
  it('accepts a goal that sums to 100%', () => {
    expect(validateCustomIncomeGoal(goal())).toEqual({ valid: true, errors: [] });
  });

  it('accepts decimal percentages that sum exactly to 100%', () => {
    const result = validateCustomIncomeGoal(
      goal({
        slices: [
          { id: 'essentials', name: 'Contas e Essenciais', percentBp: 5000, essentials: true },
          { id: 'custom-1', name: 'A', percentBp: 3333, essentials: false },
          { id: 'custom-2', name: 'B', percentBp: 1667, essentials: false },
        ],
      }),
    );
    expect(result.valid).toBe(true);
  });

  it('rejects a sum different from 100% and says by how much', () => {
    const result = validateCustomIncomeGoal(
      goal({
        slices: [
          { id: 'essentials', name: 'Contas e Essenciais', percentBp: 6000, essentials: true },
          { id: 'custom-1', name: 'Viagem', percentBp: 3000, essentials: false },
        ],
      }),
    );
    expect(result.valid).toBe(false);
    expect(result.errors).toContain('A soma dos percentuais deve ser 100%. Faltam 10%.');
  });

  it('reports an excess when the sum is above 100%', () => {
    const result = validateCustomIncomeGoal(
      goal({
        slices: [
          { id: 'essentials', name: 'Contas e Essenciais', percentBp: 6000, essentials: true },
          { id: 'custom-1', name: 'Viagem', percentBp: 5000, essentials: false },
        ],
      }),
    );
    expect(result.errors).toContain('A soma dos percentuais deve ser 100%. Passou 10%.');
  });

  it('requires a name for the goal and for every other slice', () => {
    const result = validateCustomIncomeGoal(
      goal({
        name: '  ',
        slices: [
          { id: 'essentials', name: 'Contas e Essenciais', percentBp: 6000, essentials: true },
          { id: 'custom-1', name: ' ', percentBp: 4000, essentials: false },
        ],
      }),
    );
    expect(result.errors).toEqual(
      expect.arrayContaining(['Informe o nome do objetivo.', 'Informe o nome de todas as fatias.']),
    );
  });

  it('requires essentials to be greater than zero and at least one other slice', () => {
    const noEssentials = validateCustomIncomeGoal(
      goal({
        slices: [
          { id: 'essentials', name: 'Contas e Essenciais', percentBp: 0, essentials: true },
          { id: 'custom-1', name: 'Viagem', percentBp: 10000, essentials: false },
        ],
      }),
    );
    expect(noEssentials.errors).toContain('Contas e Essenciais precisa ter mais de 0%.');

    const onlyEssentials = validateCustomIncomeGoal(
      goal({ slices: [{ id: 'essentials', name: 'Contas e Essenciais', percentBp: 10000, essentials: true }] }),
    );
    expect(onlyEssentials.errors).toContain('Inclua ao menos uma fatia além de Contas e Essenciais.');
  });

  it('rejects zero percent and duplicate names in the other slices', () => {
    const result = validateCustomIncomeGoal(
      goal({
        slices: [
          { id: 'essentials', name: 'Contas e Essenciais', percentBp: 6000, essentials: true },
          { id: 'custom-1', name: 'Viagem', percentBp: 4000, essentials: false },
          { id: 'custom-2', name: 'viagem', percentBp: 0, essentials: false },
        ],
      }),
    );
    expect(result.errors).toEqual(
      expect.arrayContaining(['Cada fatia precisa ter mais de 0%.', 'Use nomes diferentes nas fatias.']),
    );
  });

  it('limits the number of slices', () => {
    const slices = [
      { id: 'essentials', name: 'Contas e Essenciais', percentBp: 1000, essentials: true },
      ...Array.from({ length: 5 }, (_, index) => ({
        id: `custom-${index}`,
        name: `Fatia ${index}`,
        percentBp: 1800,
        essentials: false,
      })),
    ];
    const result = validateCustomIncomeGoal(goal({ slices }));
    expect(result.errors).toContain('Use no máximo 4 fatias além de Contas e Essenciais.');
  });
});
