import type {
  IncomeAssistantConfig,
  IncomeSplitApplicationLine,
} from '../domain/income-assistant/income-assistant-config';
import { DEMO_CASH_BOX_IDS } from './demo-cash-box-data';

const free = (amountCents: number): IncomeSplitApplicationLine => ({
  name: 'Contas e Essenciais',
  amountCents,
  destination: 'Saldo livre',
  destinationKind: 'free-balance',
});
const box = (
  name: string,
  amountCents: number,
  boxName: string,
  cashBoxId: string,
): IncomeSplitApplicationLine => ({ name, amountCents, destination: boxName, destinationKind: 'cash-box', cashBoxId });

const RESERVE = 'Reserva de emergência';
const TRAVEL = 'Viagem 2026';
const GOALS = 'Metas do ano';

/**
 * Divisões de exemplo da demo (meses anteriores ao mês atual da demo, para não marcar "já aplicado").
 * Fevereiro/2026 tem três divisões (R$ 3.000, R$ 500 e R$ 100; uma de objetivo personalizado) para mostrar vários lançamentos no mesmo mês.
 */
export function buildDemoIncomeAssistantConfig(): IncomeAssistantConfig {
  return {
    destinations: {},
    applications: [
      {
        id: 'a4000000-0000-4000-8000-000000000001',
        month: '2025-10',
        incomeCents: 260_000,
        goalId: '50-30-20',
        appliedOn: '2025-10-06',
      },
      {
        id: 'a4000000-0000-4000-8000-000000000002',
        month: '2025-11',
        incomeCents: 280_000,
        goalId: '50-30-20',
        appliedOn: '2025-11-06',
        goalLabel: 'Equilibrado (50/30/20)',
        lines: [
          free(140_000),
          box('Lazer e Livre', 84_000, TRAVEL, DEMO_CASH_BOX_IDS.travel),
          box('Caixinhas', 56_000, RESERVE, DEMO_CASH_BOX_IDS.reserve),
        ],
      },
      {
        id: 'a4000000-0000-4000-8000-000000000003',
        month: '2025-12',
        incomeCents: 280_000,
        goalId: '60-20-20',
        appliedOn: '2025-12-05',
        goalLabel: 'Contas altas (60/20/20)',
        lines: [
          free(168_000),
          box('Lazer e Livre', 56_000, RESERVE, DEMO_CASH_BOX_IDS.reserve),
          box('Caixinhas', 56_000, GOALS, DEMO_CASH_BOX_IDS.goals),
        ],
      },
      {
        id: 'a4000000-0000-4000-8000-000000000004',
        month: '2026-01',
        incomeCents: 320_000,
        goalId: '50-20-30',
        appliedOn: '2026-01-07',
        goalLabel: 'Foco em caixinhas (50/20/30)',
        lines: [
          free(160_000),
          box('Lazer e Livre', 64_000, TRAVEL, DEMO_CASH_BOX_IDS.travel),
          box('Caixinhas', 96_000, GOALS, DEMO_CASH_BOX_IDS.goals),
        ],
      },
      {
        id: 'a4000000-0000-4000-8000-000000000005',
        month: '2026-02',
        incomeCents: 300_000,
        goalId: '50-30-20',
        appliedOn: '2026-02-05',
        goalLabel: 'Equilibrado (50/30/20)',
        lines: [
          free(150_000),
          box('Lazer e Livre', 90_000, TRAVEL, DEMO_CASH_BOX_IDS.travel),
          box('Caixinhas', 60_000, RESERVE, DEMO_CASH_BOX_IDS.reserve),
        ],
      },
      {
        id: 'a4000000-0000-4000-8000-000000000006',
        month: '2026-02',
        incomeCents: 50_000,
        goalId: 'custom',
        appliedOn: '2026-02-12',
        goalLabel: 'Meu plano (40/40/20)',
        lines: [
          { name: 'Essenciais', amountCents: 20_000, destination: 'Saldo livre', destinationKind: 'free-balance' },
          box('Viagem', 20_000, TRAVEL, DEMO_CASH_BOX_IDS.travel),
          box('Metas', 10_000, GOALS, DEMO_CASH_BOX_IDS.goals),
        ],
      },
      {
        id: 'a4000000-0000-4000-8000-000000000007',
        month: '2026-02',
        incomeCents: 10_000,
        goalId: '60-20-20',
        appliedOn: '2026-02-20',
        goalLabel: 'Contas altas (60/20/20)',
        lines: [free(6_000), box('Lazer e Livre', 2_000, RESERVE, DEMO_CASH_BOX_IDS.reserve), box('Caixinhas', 2_000, GOALS, DEMO_CASH_BOX_IDS.goals)],
      },
    ],
  };
}
