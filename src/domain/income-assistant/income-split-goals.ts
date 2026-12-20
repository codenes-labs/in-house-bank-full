import { SALARY_SPLIT_STRATEGIES } from '../landing/salary-split-strategies';
import type { IncomeAssistantConfig } from './income-assistant-config';

/** Fatia fixa: sempre vai para o Saldo livre e nunca tem caixinha configurável. */
export const ESSENTIALS_SLICE_ID = 'essentials';
export const ESSENTIALS_SLICE_NAME = 'Contas e Essenciais';
export const CUSTOM_GOAL_ID = 'custom';

export interface IncomeSplitSlice {
  id: string;
  name: string;
  /** Pontos-base: 10000 = 100%. */
  percentBp: number;
  essentials: boolean;
}

export interface IncomeSplitGoal {
  id: string;
  label: string;
  slices: IncomeSplitSlice[];
}

const LEISURE_SLICE_ID = 'leisure';
const SAVINGS_SLICE_ID = 'savings';

/** Objetivos prontos: mesma fonte do simulador da página inicial (`SALARY_SPLIT_STRATEGIES`). */
export const PRESET_INCOME_SPLIT_GOALS: readonly IncomeSplitGoal[] = SALARY_SPLIT_STRATEGIES.map((strategy) => ({
  id: strategy.id,
  label: strategy.label,
  slices: [
    { id: ESSENTIALS_SLICE_ID, name: ESSENTIALS_SLICE_NAME, percentBp: strategy.percents.essentials * 100, essentials: true },
    { id: LEISURE_SLICE_ID, name: 'Lazer e Livre', percentBp: strategy.percents.leisure * 100, essentials: false },
    { id: SAVINGS_SLICE_ID, name: 'Caixinhas', percentBp: strategy.percents.savings * 100, essentials: false },
  ],
}));

export function isPresetGoalId(goalId: string): boolean {
  return PRESET_INCOME_SPLIT_GOALS.some((goal) => goal.id === goalId);
}

export function resolveIncomeSplitGoals(config: IncomeAssistantConfig): IncomeSplitGoal[] {
  const goals = PRESET_INCOME_SPLIT_GOALS.map((goal) => ({ ...goal, slices: goal.slices.map((slice) => ({ ...slice })) }));
  if (config.customGoal) {
    goals.push({
      id: CUSTOM_GOAL_ID,
      label: config.customGoal.name,
      slices: config.customGoal.slices.map((slice) => ({ ...slice })),
    });
  }
  return goals;
}
