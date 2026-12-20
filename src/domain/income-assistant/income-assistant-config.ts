import type { CalendarDate } from '../models/calendar-date';
import {
  CUSTOM_GOAL_ID,
  ESSENTIALS_SLICE_ID,
  PRESET_INCOME_SPLIT_GOALS,
  type IncomeSplitSlice,
} from './income-split-goals';
import { validateCustomIncomeGoal } from './validate-custom-income-goal';

export const MAX_STORED_INCOME_APPLICATIONS = 36;

export interface IncomeSplitCustomGoal {
  name: string;
  slices: IncomeSplitSlice[];
}

/** O que uma fatia recebeu no momento da aplicação (texto guardado, não muda se a caixinha for renomeada). */
export interface IncomeSplitApplicationLine {
  name: string;
  amountCents: number;
  /** `Saldo livre` ou o nome da caixinha. */
  destination: string;
  /** Tipo do destino. Registros antigos não têm; aí vale só o nome. */
  destinationKind?: 'free-balance' | 'cash-box';
  /** Id da caixinha quando `destinationKind` é `cash-box`. */
  cashBoxId?: string;
}

const MAX_APPLICATION_LINES = 12;
const LABEL_MAX_LENGTH = 80;

/** Registro de uma divisão confirmada. Serve para avisar de repetição no mesmo mês. */
export interface IncomeSplitApplication {
  id: string;
  /** `YYYY-MM` */
  month: string;
  incomeCents: number;
  goalId: string;
  appliedOn: CalendarDate;
  /** Nome do objetivo na hora (registros antigos não têm). */
  goalLabel?: string;
  lines?: IncomeSplitApplicationLine[];
}

/** Configuração por usuário, guardada em `settings.income_assistant` (jsonb, protegida por RLS). */
export interface IncomeAssistantConfig {
  /** objetivo -> fatia -> caixinha. A fatia Essenciais nunca entra aqui. */
  destinations: Record<string, Record<string, string>>;
  customGoal?: IncomeSplitCustomGoal;
  applications: IncomeSplitApplication[];
}

export function createEmptyIncomeAssistantConfig(): IncomeAssistantConfig {
  return { destinations: {}, applications: [] };
}

export type IncomeApplicationStatus =
  | { kind: 'none' }
  | { kind: 'same-income'; application: IncomeSplitApplication }
  | { kind: 'other-income'; application: IncomeSplitApplication };

export function findIncomeApplicationStatus(
  applications: readonly IncomeSplitApplication[],
  month: string,
  incomeCents: number,
): IncomeApplicationStatus {
  const inMonth = applications.filter((application) => application.month === month);
  const same = inMonth.find((application) => application.incomeCents === incomeCents);
  if (same) {
    return { kind: 'same-income', application: same };
  }
  const latest = inMonth.at(-1);
  return latest ? { kind: 'other-income', application: latest } : { kind: 'none' };
}

export function appendIncomeApplication(
  config: IncomeAssistantConfig,
  application: IncomeSplitApplication,
): IncomeAssistantConfig {
  return {
    ...config,
    applications: [...config.applications, application].slice(-MAX_STORED_INCOME_APPLICATIONS),
  };
}

export function setIncomeSliceDestination(
  config: IncomeAssistantConfig,
  goalId: string,
  sliceId: string,
  cashBoxId: string | null,
): IncomeAssistantConfig {
  if (sliceId === ESSENTIALS_SLICE_ID) {
    return config;
  }
  const goalDestinations = { ...(config.destinations[goalId] ?? {}) };
  if (cashBoxId) {
    goalDestinations[sliceId] = cashBoxId;
  } else {
    delete goalDestinations[sliceId];
  }
  const destinations = { ...config.destinations, [goalId]: goalDestinations };
  if (Object.keys(goalDestinations).length === 0) {
    delete destinations[goalId];
  }
  return { ...config, destinations };
}

const ID_MAX_LENGTH = 64;
const MONTH_PATTERN = /^\d{4}-(0[1-9]|1[0-2])$/;
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isShortText(value: unknown): value is string {
  return typeof value === 'string' && value.length > 0 && value.length <= ID_MAX_LENGTH;
}

function parseCustomGoal(raw: unknown): IncomeSplitCustomGoal | undefined {
  if (!isRecord(raw) || typeof raw['name'] !== 'string' || !Array.isArray(raw['slices'])) {
    return undefined;
  }
  const slices: IncomeSplitSlice[] = [];
  for (const item of raw['slices']) {
    if (
      !isRecord(item) ||
      !isShortText(item['id']) ||
      typeof item['name'] !== 'string' ||
      typeof item['percentBp'] !== 'number' ||
      !Number.isInteger(item['percentBp'])
    ) {
      return undefined;
    }
    slices.push({
      id: item['id'],
      name: item['name'],
      percentBp: item['percentBp'],
      essentials: item['id'] === ESSENTIALS_SLICE_ID,
    });
  }
  const goal = { name: raw['name'], slices };
  return validateCustomIncomeGoal(goal).valid ? goal : undefined;
}

function parseApplication(raw: unknown): IncomeSplitApplication | null {
  if (
    !isRecord(raw) ||
    !isShortText(raw['id']) ||
    typeof raw['month'] !== 'string' ||
    !MONTH_PATTERN.test(raw['month']) ||
    typeof raw['incomeCents'] !== 'number' ||
    !Number.isInteger(raw['incomeCents']) ||
    raw['incomeCents'] <= 0 ||
    !isShortText(raw['goalId']) ||
    typeof raw['appliedOn'] !== 'string' ||
    !DATE_PATTERN.test(raw['appliedOn'])
  ) {
    return null;
  }
  const application: IncomeSplitApplication = {
    id: raw['id'],
    month: raw['month'],
    incomeCents: raw['incomeCents'],
    goalId: raw['goalId'],
    appliedOn: raw['appliedOn'],
  };
  const goalLabel = raw['goalLabel'];
  if (typeof goalLabel === 'string' && goalLabel.length > 0 && goalLabel.length <= LABEL_MAX_LENGTH) {
    application.goalLabel = goalLabel;
  }
  if (Array.isArray(raw['lines'])) {
    const lines = raw['lines']
      .map(parseApplicationLine)
      .filter((line): line is IncomeSplitApplicationLine => line !== null)
      .slice(0, MAX_APPLICATION_LINES);
    if (lines.length > 0) {
      application.lines = lines;
    }
  }
  return application;
}

function parseApplicationLine(raw: unknown): IncomeSplitApplicationLine | null {
  if (
    !isRecord(raw) ||
    typeof raw['name'] !== 'string' ||
    raw['name'].length === 0 ||
    raw['name'].length > LABEL_MAX_LENGTH ||
    typeof raw['destination'] !== 'string' ||
    raw['destination'].length === 0 ||
    raw['destination'].length > LABEL_MAX_LENGTH ||
    typeof raw['amountCents'] !== 'number' ||
    !Number.isInteger(raw['amountCents']) ||
    raw['amountCents'] <= 0
  ) {
    return null;
  }
  const line: IncomeSplitApplicationLine = { name: raw['name'], amountCents: raw['amountCents'], destination: raw['destination'] };
  if (raw['destinationKind'] === 'free-balance') {
    line.destinationKind = 'free-balance';
  } else if (raw['destinationKind'] === 'cash-box' && typeof raw['cashBoxId'] === 'string' && raw['cashBoxId'].length > 0 && raw['cashBoxId'].length <= LABEL_MAX_LENGTH) {
    line.destinationKind = 'cash-box';
    line.cashBoxId = raw['cashBoxId'];
  }
  return line;
}

/** Normaliza o que vem do banco, do backup ou da rede: descarta o que for inválido, nunca lança. */
export function parseIncomeAssistantConfig(raw: unknown): IncomeAssistantConfig {
  const config = createEmptyIncomeAssistantConfig();
  if (!isRecord(raw)) {
    return config;
  }

  const customGoal = parseCustomGoal(raw['customGoal']);
  if (customGoal) {
    config.customGoal = customGoal;
  }

  const knownSlicesByGoal = new Map<string, Set<string>>();
  for (const goal of PRESET_INCOME_SPLIT_GOALS) {
    knownSlicesByGoal.set(goal.id, new Set(goal.slices.filter((slice) => !slice.essentials).map((slice) => slice.id)));
  }
  if (customGoal) {
    knownSlicesByGoal.set(
      CUSTOM_GOAL_ID,
      new Set(customGoal.slices.filter((slice) => !slice.essentials).map((slice) => slice.id)),
    );
  }

  if (isRecord(raw['destinations'])) {
    for (const [goalId, slices] of Object.entries(raw['destinations'])) {
      const known = knownSlicesByGoal.get(goalId);
      if (!known || !isRecord(slices)) {
        continue;
      }
      const kept: Record<string, string> = {};
      for (const [sliceId, cashBoxId] of Object.entries(slices)) {
        if (known.has(sliceId) && isShortText(cashBoxId)) {
          kept[sliceId] = cashBoxId;
        }
      }
      if (Object.keys(kept).length > 0) {
        config.destinations[goalId] = kept;
      }
    }
  }

  if (Array.isArray(raw['applications'])) {
    config.applications = raw['applications']
      .map(parseApplication)
      .filter((item): item is IncomeSplitApplication => item !== null)
      .slice(-MAX_STORED_INCOME_APPLICATIONS);
  }

  return config;
}
