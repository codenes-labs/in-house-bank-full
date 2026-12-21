import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { applyIncomeSplitWrites } from '../domain/income-assistant/apply-income-split-writes';
import { buildIncomeSplitOperations } from '../domain/income-assistant/build-income-split-operations';
import { buildIncomeSplitPlan } from '../domain/income-assistant/build-income-split-plan';
import {
  appendIncomeApplication,
  createEmptyIncomeAssistantConfig,
  setIncomeSliceDestination,
} from '../domain/income-assistant/income-assistant-config';
import { applicationLinesFromPlan } from '../domain/income-assistant/income-history';
import { resolveIncomeSplitGoals } from '../domain/income-assistant/income-split-goals';
import { createId } from '../domain/ids/create-id';
import type { Settings } from '../domain/models/settings';
import { createHttpBankRepository } from '../repositories/http-bank-repository';
import type { BankSnapshot } from '../repositories/bank-repository';
import { createViteDevApiHandler } from './vite-api-handler';
import { createPgCompatSql } from './pg-neon-compat';
import { signAccessToken } from './jwt';
import { ACCESS_TOKEN_TTL_SECONDS } from '../domain/auth/access-token-policy';

const databaseUrl = process.env.DATABASE_URL?.trim();
const jwtSecret = process.env.JWT_SECRET?.trim();
const run = process.env.RUN_ASSISTANT_PERSISTENCE === '1' && Boolean(databaseUrl && jwtSecret && jwtSecret.length >= 32);

/**
 * Ida e volta pelo handler real e pelo Postgres: o que o Assistente grava volta no GET /api/bank
 * (conta NÃO demo). Opt-in: `RUN_ASSISTANT_PERSISTENCE=1` com DATABASE_URL e JWT_SECRET.
 */
describe.skipIf(!run)('Assistente financeiro: persistência (conta real, Postgres)', () => {
  const userId = createId();
  const email = `assistente-${userId}@persistencia.test`;
  const handler = createViteDevApiHandler({ databaseUrl, jwtSecret, passwordRecoverEnabled: false, signUpEnabled: false });
  const sql = createPgCompatSql(databaseUrl ?? '');
  let token = '';

  beforeAll(async () => {
    await handler(new Request('http://localhost/api/health'));
    // primeira chamada autenticada dispara bootstrap + patches
    await handler(new Request('http://localhost/api/bank'));
    await sql`insert into users (id, email, password_hash, account_kind) values (${userId}::uuid, ${email}, 'x', 'standard')`;
    token = await signAccessToken({ secret: jwtSecret ?? '', expiresInSeconds: ACCESS_TOKEN_TTL_SECONDS }, { userId, email });
    const fetchViaHandler = (input: RequestInfo | URL, init?: RequestInit) =>
      handler(new Request(new URL(String(input), 'http://localhost'), init));
    vi.stubGlobal('fetch', fetchViaHandler);
    vi.stubGlobal('localStorage', {
      getItem: () => token,
      setItem: () => undefined,
      removeItem: () => undefined,
    });
  }, 60_000);

  afterAll(async () => {
    vi.unstubAllGlobals();
    await sql`delete from users where id = ${userId}::uuid`;
  });

  const repo = () => createHttpBankRepository();
  const load = (): Promise<BankSnapshot> => repo().load();

  it('destinos e objetivo próprio salvos em Ajustes voltam no GET /api/bank', async () => {
    const before = await load();
    const preset = resolveIncomeSplitGoals(createEmptyIncomeAssistantConfig())[0]!;
    const slice = preset.slices.find((item) => !item.essentials)!;
    const box = { id: createId(), name: 'Reserva', institution: 'Banco', cdiPercent: 100, balanceCents: 0 };
    await repo().saveCashBox(box);
    const config = setIncomeSliceDestination(before.settings.incomeAssistant ?? createEmptyIncomeAssistantConfig(), preset.id, slice.id, box.id);
    await repo().saveSettings({ ...before.settings, incomeAssistant: config });

    const after = await load();
    expect(after.settings.incomeAssistant?.destinations[preset.id]?.[slice.id]).toBe(box.id);
    expect(after.cashBoxes.map((item) => item.id)).toContain(box.id);
  });

  it('salvar outra configuração (ex.: tema) sem o campo não apaga os destinos', async () => {
    const before = await load();
    const { incomeAssistant: _ignored, ...withoutField } = before.settings;
    await repo().saveSettings({ ...withoutField, theme: 'dark' } as Settings);
    const after = await load();
    expect(after.settings.theme).toBe('dark');
    expect(after.settings.incomeAssistant).toEqual(before.settings.incomeAssistant);
  });

  it('aplicar uma divisão grava registro, Saldo livre e aportes, e tudo volta no GET', async () => {
    const before = await load();
    const config0 = before.settings.incomeAssistant ?? createEmptyIncomeAssistantConfig();
    const goal = resolveIncomeSplitGoals(config0)[0]!;
    const boxes = before.cashBoxes;
    // Fatias sem caixinha: completa com a caixinha criada no teste anterior para poder confirmar.
    let config = config0;
    for (const slice of goal.slices.filter((item) => !item.essentials)) {
      config = setIncomeSliceDestination(config, goal.id, slice.id, boxes[0]!.id);
    }
    const plan2 = buildIncomeSplitPlan({ goal, incomeCents: 100_000, destinations: config.destinations[goal.id] ?? {}, cashBoxes: boxes });
    expect(plan2.canConfirm).toBe(true);
    const operations = buildIncomeSplitOperations(plan2, {
      cashBoxes: boxes,
      month: '2026-12',
      date: '2026-12-20',
      recordedAt: new Date().toISOString(),
      createId,
    });
    const next = appendIncomeApplication(config, {
      id: createId(),
      month: '2026-12',
      incomeCents: 100_000,
      goalId: goal.id,
      appliedOn: '2026-12-20',
      goalLabel: goal.label,
      lines: applicationLinesFromPlan(plan2),
    });
    await applyIncomeSplitWrites(repo(), before.settings, next, operations);

    const after = await load();
    expect(after.settings.incomeAssistant?.applications).toHaveLength(1);
    expect(after.settings.incomeAssistant?.applications[0]?.lines?.length).toBeGreaterThan(0);
    expect(after.settings.freeBalanceCents).toBe(before.settings.freeBalanceCents + (operations.freeBalanceDeposit?.amountCents ?? 0));
    expect(after.freeBalanceDeposits).toHaveLength(1);
    expect(after.cashBoxMovements).toHaveLength(operations.cashBoxOperations.length);
  });
});
