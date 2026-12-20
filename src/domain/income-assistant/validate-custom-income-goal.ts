import type { IncomeSplitCustomGoal } from './income-assistant-config';
import { ESSENTIALS_SLICE_ID } from './income-split-goals';
import { FULL_PERCENT_BP, formatPercentBp } from './percent-bp';

export const MAX_CUSTOM_OTHER_SLICES = 4;
export const CUSTOM_GOAL_NAME_MAX_LENGTH = 30;
export const CUSTOM_SLICE_NAME_MAX_LENGTH = 24;

export interface CustomIncomeGoalValidation {
  valid: boolean;
  errors: string[];
}

export function validateCustomIncomeGoal(goal: IncomeSplitCustomGoal): CustomIncomeGoalValidation {
  const errors: string[] = [];
  const essentials = goal.slices.filter((slice) => slice.essentials);
  const others = goal.slices.filter((slice) => !slice.essentials);

  if (!goal.name.trim()) {
    errors.push('Informe o nome do objetivo.');
  } else if (goal.name.trim().length > CUSTOM_GOAL_NAME_MAX_LENGTH) {
    errors.push(`O nome do objetivo deve ter no máximo ${CUSTOM_GOAL_NAME_MAX_LENGTH} caracteres.`);
  }

  if (essentials.length !== 1 || essentials[0]?.id !== ESSENTIALS_SLICE_ID) {
    errors.push('O objetivo precisa de uma fatia Contas e Essenciais.');
  } else if (essentials[0].percentBp <= 0) {
    errors.push('Contas e Essenciais precisa ter mais de 0%.');
  }

  if (others.length === 0) {
    errors.push('Inclua ao menos uma fatia além de Contas e Essenciais.');
  } else if (others.length > MAX_CUSTOM_OTHER_SLICES) {
    errors.push(`Use no máximo ${MAX_CUSTOM_OTHER_SLICES} fatias além de Contas e Essenciais.`);
  }

  if (others.some((slice) => !slice.name.trim())) {
    errors.push('Informe o nome de todas as fatias.');
  } else if (others.some((slice) => slice.name.trim().length > CUSTOM_SLICE_NAME_MAX_LENGTH)) {
    errors.push(`Os nomes das fatias devem ter no máximo ${CUSTOM_SLICE_NAME_MAX_LENGTH} caracteres.`);
  }

  if (others.some((slice) => !Number.isInteger(slice.percentBp) || slice.percentBp <= 0)) {
    errors.push('Cada fatia precisa ter mais de 0%.');
  }

  const names = others.map((slice) => slice.name.trim().toLowerCase()).filter(Boolean);
  if (new Set(names).size !== names.length) {
    errors.push('Use nomes diferentes nas fatias.');
  }

  const sum = goal.slices.reduce((total, slice) => total + slice.percentBp, 0);
  if (sum < FULL_PERCENT_BP) {
    errors.push(`A soma dos percentuais deve ser 100%. Faltam ${formatPercentBp(FULL_PERCENT_BP - sum)}.`);
  } else if (sum > FULL_PERCENT_BP) {
    errors.push(`A soma dos percentuais deve ser 100%. Passou ${formatPercentBp(sum - FULL_PERCENT_BP)}.`);
  }

  return { valid: errors.length === 0, errors };
}
