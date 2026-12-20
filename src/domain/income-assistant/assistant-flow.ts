import type { CashBox } from '../models/cash-box';
import type { IncomeSplitPlan, IncomeSplitPlanLine } from './build-income-split-plan';
import type { IncomeAssistantConfig, IncomeSplitApplicationLine } from './income-assistant-config';
import type { IncomeSplitGoal } from './income-split-goals';
import { formatPercentBp } from './percent-bp';

/** O objetivo inicial é sempre um id que existe (o primeiro da lista, Equilibrado). */
export function initialGoalId(goals: readonly IncomeSplitGoal[]): string {
  return goals[0]?.id ?? '';
}

/** Objetivo escolhido; id desconhecido (ex.: histórico antigo) cai no primeiro. */
export function resolveSelectedGoal(goals: readonly IncomeSplitGoal[], goalId: string): IncomeSplitGoal | undefined {
  return goals.find((goal) => goal.id === goalId) ?? goals[0];
}

/** Destinos salvos em Ajustes, com as escolhas feitas na hora por cima. */
export function effectiveDestinations(
  config: IncomeAssistantConfig,
  goalId: string,
  overrides: Record<string, Record<string, string>>,
): Record<string, string> {
  return { ...(config.destinations[goalId] ?? {}), ...(overrides[goalId] ?? {}) };
}

/** `Equilibrado (50/30/20)` -> `Equilibrado`. */
export function shortGoalLabel(label: string): string {
  return label.replace(/\s*\([^)]*\)\s*$/, '').trim();
}

/** `50% · 30% · 20%` */
export function goalPercentsText(goal: IncomeSplitGoal): string {
  return goal.slices.map((slice) => formatPercentBp(slice.percentBp)).join(' · ');
}

/** Motivo escrito do bloqueio do botão Aplicar; `null` quando pode aplicar. */
export function planBlockReason(plan: IncomeSplitPlan): string | null {
  if (plan.canConfirm) {
    return null;
  }
  const first = plan.blockers[0];
  if (!first || first.code === 'INVALID_INCOME') {
    return 'Informe a renda para continuar.';
  }
  if (first.code === 'INVALID_GOAL') {
    return 'Revise o objetivo: a soma precisa fechar 100%.';
  }
  const missing = plan.blockers.flatMap((blocker) => (blocker.code === 'MISSING_DESTINATION' ? [blocker.name] : []));
  if (missing.length > 0) {
    return `Escolha a caixinha de ${missing.join(' e ')}.`;
  }
  const limit = plan.blockers.find((blocker) => blocker.code === 'LIMIT_EXCEEDED');
  return limit && limit.code === 'LIMIT_EXCEEDED' ? `A caixinha ${limit.cashBoxName} não aceita esse valor. Escolha outra.` : 'Revise a divisão.';
}

export type DestinationBadgeKind = 'fixed' | 'defined' | 'missing';

/** Selo do destino de uma fatia: Essenciais é fixa; as outras estão definidas ou sem caixinha. */
export function destinationBadgeKind(line: IncomeSplitPlanLine, essentials: boolean): DestinationBadgeKind {
  if (essentials) {
    return 'fixed';
  }
  return line.destination.kind === 'cash-box' ? 'defined' : 'missing';
}

/**
 * Rota do destino de uma linha do registro. Linhas novas guardam o tipo e o id da caixinha, então uma
 * caixinha chamada "Saldo livre" não vira o Saldo livre. Linhas antigas só têm o nome: viram link
 * apenas quando o nome aponta para um único alvo.
 */
export function destinationRouteFor(line: IncomeSplitApplicationLine, cashBoxes: readonly CashBox[]): string | null {
  if (line.destinationKind === 'free-balance') {
    return '/financeiro/saldo-livre';
  }
  if (line.destinationKind === 'cash-box') {
    return cashBoxes.some((box) => box.id === line.cashBoxId) ? `/caixinhas/${line.cashBoxId}` : null;
  }
  const matches = cashBoxes.filter((box) => box.name === line.destination);
  if (line.destination === 'Saldo livre') {
    return matches.length === 0 ? '/financeiro/saldo-livre' : null;
  }
  return matches.length === 1 && matches[0] ? `/caixinhas/${matches[0].id}` : null;
}

/** A barra de abas do celular (65px) cobre o rodapé: o botão Aplicar só conta como visível acima dela. */
export const APPLY_OBSERVER_ROOT_MARGIN = '0px 0px -72px 0px';

/** A barra fixa do celular só some quando a maior parte do botão Aplicar do card está na tela. */
export function mobileBarVisible(applyButtonRatio: number): boolean {
  return applyButtonRatio < 0.5;
}

/** Texto curto no lugar do botão da barra fixa quando aplicar está bloqueado; `null` quando pode. */
export function mobileBlockLabel(plan: IncomeSplitPlan): string | null {
  if (plan.canConfirm) {
    return null;
  }
  const first = plan.blockers[0];
  if (!first || first.code === 'INVALID_INCOME') {
    return 'Informe a renda';
  }
  if (plan.blockers.some((blocker) => blocker.code === 'MISSING_DESTINATION')) {
    return 'Falta caixinha';
  }
  return 'Revise a divisão';
}
