import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Lock, Plus, Trash2 } from 'lucide-react';
import { SplitSumValidator } from '../../components/assistant/assistant-parts';
import { useBank } from '../../components/bank-context';
import { OverlayPanel } from '../../components/overlay-panel';
import {
  CancelActionButton,
  CreatePrimaryAction,
  DeleteActionButton,
  SaveActionButton,
  formActionRowClassName,
} from '../../components/standard-action-buttons';
import { Button, Card, EmptyState, Field, SelectInput, TextInput } from '../../components/ui';
import { createEmptyIncomeAssistantConfig } from '../../domain/income-assistant/income-assistant-config';
import {
  CUSTOM_GOAL_ID,
  ESSENTIALS_SLICE_ID,
  ESSENTIALS_SLICE_NAME,
  PRESET_INCOME_SPLIT_GOALS,
} from '../../domain/income-assistant/income-split-goals';
import { formatPercentBp, parsePercentBp } from '../../domain/income-assistant/percent-bp';
import {
  CUSTOM_GOAL_NAME_MAX_LENGTH,
  CUSTOM_SLICE_NAME_MAX_LENGTH,
  MAX_CUSTOM_OTHER_SLICES,
  validateCustomIncomeGoal,
} from '../../domain/income-assistant/validate-custom-income-goal';
import { createId } from '../../domain/ids/create-id';
import { ASSISTANT_NAV_LABEL } from '../../domain/navigation/assistant-nav-label';
import { SettingsAlerts, SettingsPageHeader } from './settings-page-header';

interface DraftSlice {
  id: string;
  name: string;
  percent: string;
  cashBoxId: string;
}

interface DraftGoal {
  name: string;
  essentialsPercent: string;
  slices: DraftSlice[];
}

function toBp(raw: string): number {
  return parsePercentBp(raw) ?? 0;
}

export function SettingsAssistantPage() {
  const bank = useBank();
  const settings = bank.snapshot.settings;
  const config = settings.incomeAssistant ?? createEmptyIncomeAssistantConfig();
  const cashBoxes = bank.snapshot.cashBoxes;
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [drafts, setDrafts] = useState<Record<string, Record<string, string>>>(() => structuredClone(config.destinations));
  const [custom, setCustom] = useState<DraftGoal | null>(() =>
    config.customGoal
      ? {
          name: config.customGoal.name,
          essentialsPercent: formatPercentBp(
            config.customGoal.slices.find((slice) => slice.essentials)?.percentBp ?? 0,
          ).replace('%', ''),
          slices: config.customGoal.slices
            .filter((slice) => !slice.essentials)
            .map((slice) => ({
              id: slice.id,
              name: slice.name,
              percent: formatPercentBp(slice.percentBp).replace('%', ''),
              cashBoxId: config.destinations[CUSTOM_GOAL_ID]?.[slice.id] ?? '',
            })),
        }
      : null,
  );
  const [deleteOpen, setDeleteOpen] = useState(false);

  const boxExists = (id: string | undefined) => !!id && cashBoxes.some((box) => box.id === id);
  const presetMissing = PRESET_INCOME_SPLIT_GOALS.some((goal) =>
    goal.slices.some((slice) => !slice.essentials && !boxExists(drafts[goal.id]?.[slice.id])),
  );

  async function persist(next: typeof config, message: string) {
    setBusy(true);
    setError(null);
    try {
      await bank.saveSettings({ ...settings, incomeAssistant: next });
      setNotice(message);
    } catch {
      setNotice(null);
      setError('Não foi possível salvar. Tente de novo.');
    } finally {
      setBusy(false);
    }
  }

  function savePresets() {
    const destinations: Record<string, Record<string, string>> = {};
    for (const goal of PRESET_INCOME_SPLIT_GOALS) {
      const kept: Record<string, string> = {};
      for (const slice of goal.slices) {
        const id = drafts[goal.id]?.[slice.id];
        if (!slice.essentials && id && boxExists(id)) {
          kept[slice.id] = id;
        }
      }
      if (Object.keys(kept).length > 0) {
        destinations[goal.id] = kept;
      }
    }
    if (config.destinations[CUSTOM_GOAL_ID]) {
      destinations[CUSTOM_GOAL_ID] = config.destinations[CUSTOM_GOAL_ID];
    }
    void persist({ ...config, destinations }, 'Destinos salvos.');
  }

  const customGoal = custom
    ? {
        name: custom.name.trim(),
        slices: [
          { id: ESSENTIALS_SLICE_ID, name: ESSENTIALS_SLICE_NAME, percentBp: toBp(custom.essentialsPercent), essentials: true },
          ...custom.slices.map((slice) => ({
            id: slice.id,
            name: slice.name.trim(),
            percentBp: toBp(slice.percent),
            essentials: false,
          })),
        ],
      }
    : null;
  const validation = customGoal ? validateCustomIncomeGoal(customGoal) : null;
  const totalPercent = customGoal ? customGoal.slices.reduce((sum, slice) => sum + slice.percentBp, 0) / 100 : 0;
  const customBoxesOk = !!custom && custom.slices.every((slice) => boxExists(slice.cashBoxId));

  function saveCustom() {
    if (!customGoal || !custom || !validation?.valid || !customBoxesOk) {
      return;
    }
    const destinations = { ...config.destinations };
    destinations[CUSTOM_GOAL_ID] = Object.fromEntries(custom.slices.map((slice) => [slice.id, slice.cashBoxId]));
    void persist({ ...config, customGoal, destinations }, 'Objetivo personalizado salvo.');
  }

  function removeCustom() {
    const destinations = { ...config.destinations };
    delete destinations[CUSTOM_GOAL_ID];
    const { customGoal: _removed, ...rest } = config;
    void _removed;
    setCustom(null);
    setDeleteOpen(false);
    void persist({ ...rest, destinations }, 'Objetivo personalizado excluído.');
  }

  function updateSlice(id: string, patch: Partial<DraftSlice>) {
    setCustom((current) =>
      current ? { ...current, slices: current.slices.map((slice) => (slice.id === id ? { ...slice, ...patch } : slice)) } : current,
    );
  }

  function boxOptions() {
    return (
      <>
        <option value="">Escolher caixinha…</option>
        {cashBoxes.map((box) => (
          <option key={box.id} value={box.id}>
            {box.name}
          </option>
        ))}
      </>
    );
  }

  return (
    <div className="grid gap-4">
      <SettingsPageHeader title={ASSISTANT_NAV_LABEL} description="Caixinha de cada fatia e objetivo personalizado." />
      <SettingsAlerts notice={notice} error={error} />

      {cashBoxes.length === 0 ? (
        <div className="grid gap-3">
          <EmptyState title="Você ainda não tem caixinhas" text="Crie uma caixinha para escolher o destino de cada fatia." />
          <CreatePrimaryAction label="Criar caixinha" to="/caixinhas" />
        </div>
      ) : (
        <>
          {presetMissing ? (
            <p className="rounded-xl bg-warning-soft p-3 text-sm text-status-pending">
              Fatias sem caixinha bloqueiam a aplicação no assistente.
            </p>
          ) : null}
          <h2 className="text-lg font-semibold">Destinos por objetivo</h2>
          <div className="grid gap-3 lg:grid-cols-2 xl:grid-cols-3">
            {PRESET_INCOME_SPLIT_GOALS.map((goal) => (
              <Card key={goal.id} className="grid content-start gap-3">
                <h3 className="font-semibold">{goal.label}</h3>
                {goal.slices.map((slice) =>
                  slice.essentials ? (
                    <p key={slice.id} className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Lock className="size-4" aria-hidden /> {slice.name} {formatPercentBp(slice.percentBp)} · Saldo livre · Fixo
                    </p>
                  ) : (
                    <Field key={slice.id} label={`${slice.name} ${formatPercentBp(slice.percentBp)}`}>
                      <SelectInput
                        value={boxExists(drafts[goal.id]?.[slice.id]) ? (drafts[goal.id]?.[slice.id] ?? '') : ''}
                        onChange={(event) => {
                          const value = event.target.value;
                          setDrafts((current) => ({ ...current, [goal.id]: { ...(current[goal.id] ?? {}), [slice.id]: value } }));
                        }}
                      >
                        {boxOptions()}
                      </SelectInput>
                      {drafts[goal.id]?.[slice.id] && !boxExists(drafts[goal.id]?.[slice.id]) ? (
                        <span className="text-sm font-normal text-status-pending">A caixinha escolhida não existe mais. Escolha outra.</span>
                      ) : null}
                    </Field>
                  ),
                )}
              </Card>
            ))}
          </div>
          <SaveActionButton label="Salvar destinos" busy={busy} onClick={savePresets} />
        </>
      )}

      <h2 id="personalizado" className="text-lg font-semibold">
        Objetivo personalizado
      </h2>
      {!custom ? (
        <div className="grid gap-3">
          <EmptyState title="Nenhum objetivo personalizado" text="Crie um objetivo com suas próprias fatias e percentuais." />
          <CreatePrimaryAction
            label="Criar objetivo personalizado"
            onClick={() =>
              setCustom({
                name: '',
                essentialsPercent: '50',
                slices: [{ id: createId(), name: '', percent: '50', cashBoxId: '' }],
              })
            }
          />
        </div>
      ) : (
        <Card className="grid gap-3">
          <Field label="Nome do objetivo">
            <TextInput
              maxLength={CUSTOM_GOAL_NAME_MAX_LENGTH}
              value={custom.name}
              onChange={(event) => setCustom({ ...custom, name: event.target.value })}
            />
          </Field>
          <div className="grid gap-2 rounded-xl border border-border bg-muted/30 p-3">
            <p className="flex items-center gap-2 text-sm font-semibold">
              <Lock className="size-4" aria-hidden /> {ESSENTIALS_SLICE_NAME} · Saldo livre · Fixo
            </p>
            <Field label="Percentual (%)">
              <TextInput
                inputMode="decimal"
                value={custom.essentialsPercent}
                onChange={(event) => setCustom({ ...custom, essentialsPercent: event.target.value })}
              />
            </Field>
          </div>
          {custom.slices.map((slice) => (
            <div key={slice.id} className="grid gap-2 rounded-xl border border-border bg-muted/30 p-3 md:grid-cols-[1fr_96px_1fr_44px] md:items-end">
              <Field label="Nome da fatia">
                <TextInput
                  maxLength={CUSTOM_SLICE_NAME_MAX_LENGTH}
                  value={slice.name}
                  onChange={(event) => updateSlice(slice.id, { name: event.target.value })}
                />
              </Field>
              <Field label="%">
                <TextInput inputMode="decimal" value={slice.percent} onChange={(event) => updateSlice(slice.id, { percent: event.target.value })} />
              </Field>
              <Field label="Caixinha">
                <SelectInput value={slice.cashBoxId} onChange={(event) => updateSlice(slice.id, { cashBoxId: event.target.value })}>
                  {boxOptions()}
                </SelectInput>
              </Field>
              <button
                type="button"
                className="press inline-flex size-11 items-center justify-center rounded-lg text-status-overdue disabled:opacity-50"
                aria-label={`Remover fatia ${slice.name || ''}`.trim()}
                disabled={custom.slices.length <= 1}
                onClick={() => setCustom({ ...custom, slices: custom.slices.filter((item) => item.id !== slice.id) })}
              >
                <Trash2 className="size-5" aria-hidden />
              </button>
            </div>
          ))}
          <Button
            type="button"
            variant="soft"
            disabled={custom.slices.length >= MAX_CUSTOM_OTHER_SLICES}
            onClick={() =>
              setCustom({ ...custom, slices: [...custom.slices, { id: createId(), name: '', percent: '', cashBoxId: '' }] })
            }
          >
            <Plus className="size-4" aria-hidden /> Adicionar fatia
          </Button>
          <SplitSumValidator totalPercent={totalPercent} />
          {validation && !validation.valid ? (
            <ul className="grid gap-1 text-sm text-status-pending">
              {validation.errors
                .filter((message) => !message.startsWith('A soma'))
                .map((message) => (
                  <li key={message}>{message}</li>
                ))}
            </ul>
          ) : null}
          {!customBoxesOk ? <p className="text-sm text-status-pending">Escolha a caixinha de cada fatia para salvar.</p> : null}
          <div className={formActionRowClassName}>
            <SaveActionButton
              label="Salvar objetivo"
              busy={busy}
              disabled={!validation?.valid || !customBoxesOk}
              onClick={saveCustom}
            />
            {config.customGoal ? <DeleteActionButton label="Excluir objetivo" onClick={() => setDeleteOpen(true)} /> : null}
          </div>
        </Card>
      )}

      <p className="text-sm">
        <Link to="/assistente" className="inline-flex min-h-10 items-center font-semibold text-primary">
          Ir para {ASSISTANT_NAV_LABEL}
        </Link>
      </p>

      <OverlayPanel open={deleteOpen} title="Excluir objetivo" onClose={() => setDeleteOpen(false)}>
        <div className="grid gap-4">
          <p>Excluir o objetivo {config.customGoal?.name}? Os aportes já lançados não são alterados.</p>
          <div className={formActionRowClassName}>
            <Button type="button" variant="danger" onClick={removeCustom}>
              Excluir
            </Button>
            <CancelActionButton onClick={() => setDeleteOpen(false)} />
          </div>
        </div>
      </OverlayPanel>
    </div>
  );
}
