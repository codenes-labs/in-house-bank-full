import { describe, expect, it } from 'vitest';
import type { CashBox } from '../models/cash-box';
import {
  destinationBadgeKind,
  APPLY_OBSERVER_ROOT_MARGIN,
  destinationRouteFor,
  effectiveDestinations,
  goalPercentsText,
  initialGoalId,
  mobileBarVisible,
  mobileBlockLabel,
  planBlockReason,
  resolveSelectedGoal,
  shortGoalLabel,
} from './assistant-flow';
import { buildIncomeSplitPlan } from './build-income-split-plan';
import type { IncomeSplitApplicationLine } from './income-assistant-config';
import {
  createEmptyIncomeAssistantConfig,
  parseIncomeAssistantConfig,
  setIncomeSliceDestination,
} from './income-assistant-config';
import { PRESET_INCOME_SPLIT_GOALS, resolveIncomeSplitGoals } from './income-split-goals';

const BOXES: CashBox[] = [
  { id: 'box-a', name: 'A', institution: 'B', cdiPercent: 100, balanceCents: 0 },
  { id: 'box-b', name: 'B', institution: 'B', cdiPercent: 100, balanceCents: 0 },
];

describe('assistant flow', () => {
  const goals = resolveIncomeSplitGoals(createEmptyIncomeAssistantConfig());

  it('starts on a goal id that really exists (Equilibrado)', () => {
    const id = initialGoalId(goals);
    expect(goals.some((goal) => goal.id === id)).toBe(true);
    expect(id).toBe(PRESET_INCOME_SPLIT_GOALS[0]?.id);
    expect(id).not.toBe('balanced');
  });

  it('falls back to the first goal when the id is unknown', () => {
    expect(resolveSelectedGoal(goals, 'balanced')?.id).toBe(goals[0]?.id);
    expect(resolveSelectedGoal(goals, '50-20-30')?.id).toBe('50-20-30');
  });

  it('remembering a slice on the initial goal survives parse (server round trip)', () => {
    const goalId = initialGoalId(goals);
    const saved = setIncomeSliceDestination(createEmptyIncomeAssistantConfig(), goalId, 'leisure', 'box-a');
    const reloaded = parseIncomeAssistantConfig(JSON.parse(JSON.stringify(saved)));
    expect(reloaded.destinations[goalId]).toEqual({ leisure: 'box-a' });
  });

  it('shows the destination configured in Settings preselected', () => {
    const goalId = initialGoalId(goals);
    const config = parseIncomeAssistantConfig({ destinations: { [goalId]: { leisure: 'box-a', savings: 'box-b' } }, applications: [] });
    expect(effectiveDestinations(config, goalId, {})).toEqual({ leisure: 'box-a', savings: 'box-b' });
    expect(effectiveDestinations(config, goalId, { [goalId]: { leisure: 'box-b' } })).toEqual({ leisure: 'box-b', savings: 'box-b' });
  });

  it('ignores stored history with an unknown goal id without breaking', () => {
    const config = parseIncomeAssistantConfig({
      destinations: {},
      applications: [{ id: 'x', month: '2026-03', incomeCents: 100, goalId: 'balanced', appliedOn: '2026-03-20' }],
    });
    expect(config.applications).toHaveLength(1);
    expect(resolveSelectedGoal(resolveIncomeSplitGoals(config), config.applications[0]?.goalId ?? '')?.id).toBe(goals[0]?.id);
  });

  it('formats short labels and percents', () => {
    expect(shortGoalLabel('Equilibrado (50/30/20)')).toBe('Equilibrado');
    expect(goalPercentsText(goals[0]!)).toBe('50% · 30% · 20%');
  });

  it('explains why apply is blocked', () => {
    const goal = goals[0]!;
    expect(planBlockReason(buildIncomeSplitPlan({ incomeCents: 0, goal, destinations: {}, cashBoxes: BOXES }))).toBe(
      'Informe a renda para continuar.',
    );
    expect(planBlockReason(buildIncomeSplitPlan({ incomeCents: 450000, goal, destinations: { leisure: 'box-a' }, cashBoxes: BOXES }))).toBe(
      'Escolha a caixinha de Caixinhas.',
    );
    expect(
      planBlockReason(buildIncomeSplitPlan({ incomeCents: 450000, goal, destinations: { leisure: 'box-a', savings: 'box-b' }, cashBoxes: BOXES })),
    ).toBeNull();
  });
});

describe('assistant remake helpers', () => {
  const goal = resolveIncomeSplitGoals(createEmptyIncomeAssistantConfig())[0]!;
  const planWith = (destinations: Record<string, string>) =>
    buildIncomeSplitPlan({ incomeCents: 300000, goal, destinations, cashBoxes: BOXES });

  it('classifies the destination badge of a slice', () => {
    const plan = planWith({ leisure: 'box-a' });
    expect(destinationBadgeKind(plan.lines[0]!, true)).toBe('fixed');
    expect(destinationBadgeKind(plan.lines[1]!, false)).toBe('defined');
    expect(destinationBadgeKind(plan.lines[2]!, false)).toBe('missing');
  });

  it('routes a registry line by its stored kind and id, not by the name alone', () => {
    const line = (destination: string, extra: Partial<IncomeSplitApplicationLine> = {}): IncomeSplitApplicationLine => ({
      name: 'X',
      amountCents: 100,
      destination,
      ...extra,
    });
    expect(destinationRouteFor(line('Saldo livre', { destinationKind: 'free-balance' }), BOXES)).toBe('/financeiro/saldo-livre');
    expect(destinationRouteFor(line('A', { destinationKind: 'cash-box', cashBoxId: 'box-a' }), BOXES)).toBe('/caixinhas/box-a');
    expect(destinationRouteFor(line('Removida', { destinationKind: 'cash-box', cashBoxId: 'box-x' }), BOXES)).toBeNull();
    // caixinha chamada "Saldo livre" não leva ao Saldo livre
    const lookalike: CashBox[] = [...BOXES, { ...BOXES[0]!, id: 'box-sl', name: 'Saldo livre' }];
    expect(destinationRouteFor(line('Saldo livre', { destinationKind: 'cash-box', cashBoxId: 'box-sl' }), lookalike)).toBe('/caixinhas/box-sl');
    expect(destinationRouteFor(line('Saldo livre', { destinationKind: 'cash-box', cashBoxId: 'apagada' }), lookalike)).toBeNull();
    // duas caixinhas com o mesmo nome: o id decide
    const twins: CashBox[] = [...BOXES, { ...BOXES[0]!, id: 'box-c' }];
    expect(destinationRouteFor(line('A', { destinationKind: 'cash-box', cashBoxId: 'box-c' }), twins)).toBe('/caixinhas/box-c');
  });

  it('routes legacy registry lines (no kind) only when the name is unambiguous', () => {
    const legacy = (destination: string): IncomeSplitApplicationLine => ({ name: 'X', amountCents: 100, destination });
    expect(destinationRouteFor(legacy('Saldo livre'), BOXES)).toBe('/financeiro/saldo-livre');
    expect(destinationRouteFor(legacy('Saldo livre'), [...BOXES, { ...BOXES[0]!, id: 'box-sl', name: 'Saldo livre' }])).toBeNull();
    expect(destinationRouteFor(legacy('A'), BOXES)).toBe('/caixinhas/box-a');
    expect(destinationRouteFor(legacy('Sem caixinha'), BOXES)).toBeNull();
    expect(destinationRouteFor(legacy('Removida'), BOXES)).toBeNull();
    expect(destinationRouteFor(legacy('A'), [...BOXES, { ...BOXES[0]!, id: 'box-c' }])).toBeNull();
  });

  it('discounts the tab bar when watching the apply button', () => {
    expect(APPLY_OBSERVER_ROOT_MARGIN).toBe('0px 0px -72px 0px');
  });

  it('hides the mobile bar only when most of the apply button is on screen', () => {
    expect(mobileBarVisible(0)).toBe(true);
    expect(mobileBarVisible(0.25)).toBe(true);
    expect(mobileBarVisible(0.5)).toBe(false);
    expect(mobileBarVisible(1)).toBe(false);
  });

  it('gives a short label for the mobile bar when apply is blocked', () => {
    expect(mobileBlockLabel(planWith({ leisure: 'box-a' }))).toBe('Falta caixinha');
    expect(mobileBlockLabel(planWith({ leisure: 'box-a', savings: 'box-b' }))).toBeNull();
    expect(mobileBlockLabel(buildIncomeSplitPlan({ incomeCents: 0, goal, destinations: {}, cashBoxes: BOXES }))).toBe('Informe a renda');
  });
});
