import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, Loader2 } from 'lucide-react';
import { useAuth } from '../components/auth-context';
import { useBank } from '../components/bank-context';
import { AssistantHero } from '../components/assistant/assistant-hero';
import { AssistantMobileActionBar } from '../components/assistant/assistant-mobile-action-bar';
import { sliceColorClass } from '../components/assistant/assistant-slice-colors';
import { AssistantSliceRow } from '../components/assistant/assistant-slice-row';
import { AssistantStepHeader } from '../components/assistant/assistant-step-header';
import { AssistantExtratoLink, AssistantSummaryCard } from '../components/assistant/assistant-summary-card';
import { OverlayPanel } from '../components/overlay-panel';
import { CancelActionButton, CreatePrimaryAction, formActionRowClassName } from '../components/standard-action-buttons';
import { Button, Card, cx, EmptyState, money } from '../components/ui';
import { effectiveTodayForPresentation } from '../domain/demo/demo-presentation-reference-date';
import {
  APPLY_OBSERVER_ROOT_MARGIN,
  effectiveDestinations,
  initialGoalId,
  mobileBarVisible,
  mobileBlockLabel,
  planBlockReason,
  resolveSelectedGoal,
} from '../domain/income-assistant/assistant-flow';
import { IncomeSplitWriteError } from '../domain/income-assistant/apply-income-split-writes';
import { buildIncomeSplitOperations, formatIncomeMonth } from '../domain/income-assistant/build-income-split-operations';
import { buildIncomeSplitPlan, type IncomeSplitPlan } from '../domain/income-assistant/build-income-split-plan';
import {
  appendIncomeApplication,
  createEmptyIncomeAssistantConfig,
  findIncomeApplicationStatus,
  setIncomeSliceDestination,
} from '../domain/income-assistant/income-assistant-config';
import { applicationLinesFromPlan } from '../domain/income-assistant/income-history';
import { currentIncomeMonth, incomeMonthSentence } from '../domain/income-assistant/income-month';
import { resolveIncomeSplitGoals } from '../domain/income-assistant/income-split-goals';
import { createId } from '../domain/ids/create-id';
import { ASSISTANT_NAV_LABEL, ASSISTANT_REPORT_ROUTE } from '../domain/navigation/assistant-nav-label';
import { brlStringToCents } from '../domain/money/brl-input';
import { maskMoneyField } from '../domain/quick-generator/mask-generator-fields';

const NO_MONEY_NOTE = 'O app não movimenta dinheiro real. Os valores só registram a divisão no seu controle.';

function destinationLabel(line: IncomeSplitPlan['lines'][number]): string {
  if (line.destination.kind === 'free-balance') {
    return 'Saldo livre';
  }
  return line.destination.kind === 'cash-box' ? `Caixinha ${line.destination.cashBoxName}` : 'Sem caixinha';
}

export function AssistantPage() {
  const auth = useAuth();
  const bank = useBank();
  const isDemo = auth.session?.user.isDemo ?? false;
  const today = effectiveTodayForPresentation(isDemo);
  const settings = bank.snapshot.settings;
  const config = settings.incomeAssistant ?? createEmptyIncomeAssistantConfig();
  const cashBoxes = bank.snapshot.cashBoxes;
  const goals = resolveIncomeSplitGoals(config);
  const month = currentIncomeMonth(today);

  const [incomeText, setIncomeText] = useState('');
  const [goalId, setGoalId] = useState(() => initialGoalId(resolveIncomeSplitGoals(createEmptyIncomeAssistantConfig())));
  const [overrides, setOverrides] = useState<Record<string, Record<string, string>>>({});
  const [remember, setRemember] = useState(true);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [repeat, setRepeat] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [partial, setPartial] = useState<{ posted: number; total: number } | null>(null);
  const [done, setDone] = useState<{ month: string; plan: IncomeSplitPlan } | null>(null);
  const [incomeTouched, setIncomeTouched] = useState(false);
  const applyOriginRef = useRef<HTMLElement | null>(null);
  const [summaryEl, setSummaryEl] = useState<HTMLDivElement | null>(null);
  const [applyWrapEl, setApplyWrapEl] = useState<HTMLDivElement | null>(null);
  const [applyRatio, setApplyRatio] = useState(0);

  // A barra fixa do celular some só quando a maior parte do botão Aplicar do card está na tela.
  useEffect(() => {
    if (!applyWrapEl || typeof IntersectionObserver === 'undefined') {
      return undefined;
    }
    const observer = new IntersectionObserver(([entry]) => setApplyRatio(entry?.intersectionRatio ?? 0), {
      threshold: [0, 0.25, 0.5, 0.75, 1],
      rootMargin: APPLY_OBSERVER_ROOT_MARGIN,
    });
    observer.observe(applyWrapEl);
    return () => observer.disconnect();
  }, [applyWrapEl]);
  const barVisible = mobileBarVisible(applyRatio);

  const goal = resolveSelectedGoal(goals, goalId);
  const activeGoalId = goal?.id ?? goalId;
  const incomeCents = brlStringToCents(incomeText) ?? 0;
  const destinations = effectiveDestinations(config, activeGoalId, overrides);
  const plan = goal
    ? buildIncomeSplitPlan({ incomeCents, goal, destinations, cashBoxes })
    : null;
  const status = findIncomeApplicationStatus(config.applications, month, incomeCents);
  const alreadyApplied = incomeCents > 0 && status.kind === 'same-income';

  if (!bank.ready) {
    return (
      <div className="grid gap-3" aria-busy="true">
        {[0, 1, 2].map((item) => (
          <div key={item} className="h-28 animate-pulse rounded-xl bg-muted" />
        ))}
      </div>
    );
  }
  if (bank.error) {
    return (
      <div role="alert" className="grid gap-3 rounded-xl bg-danger-soft p-4">
        <p className="text-sm text-status-overdue">Não foi possível carregar os dados.</p>
        <Button type="button" variant="soft" onClick={() => window.location.reload()}>
          Tentar de novo
        </Button>
      </div>
    );
  }

  async function chooseBox(sliceId: string, cashBoxId: string) {
    setOverrides((current) => ({ ...current, [activeGoalId]: { ...(current[activeGoalId] ?? {}), [sliceId]: cashBoxId } }));
    if (remember && cashBoxId) {
      await bank.saveSettings({
        ...settings,
        incomeAssistant: setIncomeSliceDestination(config, activeGoalId, sliceId, cashBoxId),
      });
    }
  }

  function openConfirm(again: boolean) {
    applyOriginRef.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setRepeat(again);
    setConfirmOpen(true);
  }

  async function apply() {
    if (!plan?.canConfirm) {
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const operations = buildIncomeSplitOperations(plan, {
        cashBoxes,
        month,
        date: today,
        recordedAt: new Date().toISOString(),
        createId,
      });
      const nextConfig = appendIncomeApplication(config, {
        id: createId(),
        month,
        incomeCents,
        goalId: activeGoalId,
        appliedOn: today,
        goalLabel: goal?.label,
        lines: applicationLinesFromPlan(plan),
      });
      await bank.applyIncomeSplit(nextConfig, operations);
      setDone({ month, plan });
      setConfirmOpen(false);
      setRepeat(false);
    } catch (cause) {
      setConfirmOpen(false);
      if (cause instanceof IncomeSplitWriteError && cause.partial) {
        setPartial({ posted: cause.postedCount, total: cause.totalCount });
      } else {
        setError('Não foi possível aplicar. Nada foi lançado. Tente de novo.');
      }
    } finally {
      setBusy(false);
    }
  }

  const noBoxes = cashBoxes.length === 0;
  const limits = plan?.blockers.filter((blocker) => blocker.code === 'LIMIT_EXCEEDED') ?? [];
  const customMissing = goalId === 'custom' && !config.customGoal;
  const locked = partial !== null;
  const reason = locked
    ? 'Confira o extrato antes de aplicar de novo.'
    : plan
      ? planBlockReason(plan)
      : 'Informe a renda para continuar.';
  const applyDisabled = busy || locked || !plan?.canConfirm;
  const applyLabel = alreadyApplied ? 'Aplicar de novo' : 'Aplicar no mês';
  const rounding =
    plan !== null && plan.lines.some((line) => (plan.incomeCents * line.percentBp) % 10000 !== 0);

  if (done) {
    return (
      <div className="mx-auto grid w-full max-w-[1280px] gap-4">
        <h1 className="text-3xl font-semibold">{ASSISTANT_NAV_LABEL}</h1>
        <Card className="grid gap-3 border-status-paid/40 bg-success-soft" aria-live="polite">
          <p className="flex items-center gap-2 text-lg font-semibold text-status-paid">
            <CheckCircle2 className="size-6" aria-hidden /> Divisão aplicada em {formatIncomeMonth(done.month)}
          </p>
          <ul className="grid gap-1 text-sm">
            {done.plan.lines
              .filter((line) => line.amountCents > 0)
              .map((line) => (
                <li key={line.sliceId} className="flex justify-between gap-3">
                  <span>
                    {line.name} · {destinationLabel(line)}
                  </span>
                  <span className="font-semibold tabular-nums">{money(line.amountCents)}</span>
                </li>
              ))}
          </ul>
          <div className={formActionRowClassName}>
            <Link
              to="/financeiro/saldo-livre"
              className="press inline-flex min-h-12 items-center rounded-lg bg-primary px-4 font-semibold text-primary-foreground"
            >
              Ver Saldo livre
            </Link>
            <Link
              to={ASSISTANT_REPORT_ROUTE}
              className="press inline-flex min-h-12 items-center rounded-lg bg-brand-soft px-4 font-semibold text-secondary-foreground"
            >
              Ver relatório de divisões
            </Link>
            <Button type="button" variant="soft" onClick={() => setDone(null)}>
              Nova divisão
            </Button>
          </div>
          <p className="text-sm text-foreground">O app não movimenta dinheiro real.</p>
        </Card>
      </div>
    );
  }

  const missingLine = plan?.lines.find((line) => line.destination.kind === 'missing' && line.amountCents > 0);
  const appliedOn = alreadyApplied && status.kind === 'same-income' ? status.application.appliedOn : null;
  const otherIncomeCents = status.kind === 'other-income' && incomeCents > 0 ? status.application.incomeCents : null;
  const blockLabel = locked ? 'Confira o extrato' : plan ? mobileBlockLabel(plan) : 'Informe a renda';

  function focusMissing() {
    if (missingLine) {
      document.getElementById(`assistant-slice-${missingLine.sliceId}`)?.focus();
    }
  }

  function goToSummary() {
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    summaryEl?.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
  }

  return (
    <div className="mx-auto grid w-full max-w-[1280px] gap-4 pb-28 lg:pb-0">
      <Link to="/patrimonio" className="inline-flex min-h-10 w-fit items-center text-sm font-semibold text-primary">
        Patrimônio
      </Link>

      {partial ? (
        <div role="alert" className="grid gap-2 rounded-xl bg-danger-soft p-3 text-sm text-status-overdue">
          <p className="flex items-start gap-2 font-semibold">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden /> A aplicação ficou incompleta.
          </p>
          <p>
            {partial.posted} de {partial.total} lançamentos entraram. Confira o extrato antes de qualquer nova tentativa para não duplicar valores.
          </p>
          <div className={formActionRowClassName}>
            <AssistantExtratoLink />
            <Button type="button" variant="ghost" onClick={() => setPartial(null)}>
              Entendi
            </Button>
          </div>
        </div>
      ) : null}
      {error ? (
        <p role="alert" className="rounded-xl bg-danger-soft p-3 text-sm text-status-overdue">
          {error}
        </p>
      ) : null}

      <AssistantHero
        monthSentence={incomeMonthSentence(month)}
        incomeText={incomeText}
        onIncomeChange={(value) => {
          setIncomeText(maskMoneyField(value));
          setError(null);
        }}
        onIncomeBlur={() => setIncomeTouched(true)}
        incomeError={incomeTouched && incomeCents === 0}
        goals={goals}
        goalId={activeGoalId}
        onGoalChange={setGoalId}
        customMissing={customMissing}
      />

      <div className="grid gap-4 lg:grid-cols-[minmax(0,7fr)_minmax(0,5fr)] lg:items-start">
        <div className="grid min-w-0 gap-4 lg:col-start-1">
          <Card className="grid gap-4 p-5">
            <div className="grid gap-1">
              <AssistantStepHeader step={3} title="Para onde vai cada parte?" />
              <p className="text-sm text-muted-foreground">Essenciais ficam no Saldo livre. Escolha a caixinha das outras partes.</p>
            </div>
            {noBoxes ? (
              <div className="grid gap-3">
                <EmptyState title="Você ainda não tem caixinhas" text="Crie uma caixinha para receber os aportes da divisão." />
                <CreatePrimaryAction label="Criar caixinha" to="/caixinhas" />
              </div>
            ) : incomeCents > 0 && plan && goal ? (
              <>
                <ul className="grid gap-3 sm:grid-cols-2">
                  {plan.lines.map((line, index) => (
                    <AssistantSliceRow
                      key={line.sliceId}
                      index={index}
                      line={line}
                      essentials={goal.slices.find((slice) => slice.id === line.sliceId)?.essentials ?? false}
                      cashBoxes={cashBoxes}
                      cashBoxId={destinations[line.sliceId] ?? ''}
                      selectId={`assistant-slice-${line.sliceId}`}
                      onChange={(cashBoxId) => void chooseBox(line.sliceId, cashBoxId)}
                    />
                  ))}
                </ul>
                {rounding ? (
                  <p className="text-xs text-muted-foreground">Valores em centavos. A sobra do arredondamento fica em Contas e Essenciais.</p>
                ) : null}
                {limits.map((blocker) =>
                  blocker.code === 'LIMIT_EXCEEDED' ? (
                    <p key={blocker.cashBoxId} role="alert" className="rounded-xl bg-danger-soft p-3 text-sm text-status-overdue">
                      A caixinha {blocker.cashBoxName} só aceita mais {money(blocker.availableCents)}. Escolha outra caixinha.
                    </p>
                  ) : null,
                )}
              </>
            ) : (
              <>
                <p className="text-sm text-muted-foreground">Informe sua renda para escolher as caixinhas.</p>
                <ul className="grid gap-3 sm:grid-cols-2" aria-hidden>
                  {(goal?.slices ?? []).map((slice, index) => (
                    <li
                      key={slice.id}
                      className={cx('flex items-center justify-between gap-3 rounded-xl bg-muted/40 p-4', slice.essentials ? 'sm:col-span-2' : '')}
                    >
                      <span className="flex min-w-0 items-center gap-2 font-semibold">
                        <span className={cx('size-3 shrink-0 rounded-full', sliceColorClass(index))} />
                        <span className="min-w-0 break-words">{slice.name}</span>
                      </span>
                      <span className="text-xl font-semibold whitespace-nowrap text-muted-foreground tabular-nums">R$ 0,00</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
            <div className="border-t border-border pt-4">
              <label className="flex min-h-11 w-full items-center gap-3 text-sm">
                <input type="checkbox" checked={remember} onChange={(event) => setRemember(event.target.checked)} className="size-5 shrink-0" />
                <span>
                  Lembrar caixinha para este objetivo
                  <span className="block text-xs text-muted-foreground">Na próxima vez, as caixinhas já vêm escolhidas.</span>
                </span>
              </label>
            </div>
          </Card>
        </div>

        {goal && plan ? (
          <div ref={setSummaryEl} className="min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1">
            <AssistantSummaryCard
              goal={goal}
              plan={plan}
              incomeCents={incomeCents}
              reason={reason}
              hasMissingDestination={missingLine !== undefined}
              onFocusMissing={focusMissing}
              appliedOn={appliedOn}
              otherIncomeCents={otherIncomeCents}
              applyLabel={applyLabel}
              applyVariant={alreadyApplied ? 'ghost' : 'primary'}
              applyDisabled={applyDisabled}
              onApply={() => openConfirm(alreadyApplied)}
              applyWrapRef={setApplyWrapEl}
              note={NO_MONEY_NOTE}
            />
          </div>
        ) : null}

      </div>

      <AssistantMobileActionBar
        visible={barVisible}
        totalCents={incomeCents}
        applyLabel={applyLabel}
        applyVariant={alreadyApplied ? 'soft' : 'primary'}
        applyDisabled={applyDisabled}
        blockLabel={blockLabel}
        onApply={() => openConfirm(alreadyApplied)}
        onGoToSummary={goToSummary}
      />

      <OverlayPanel
        open={confirmOpen}
        title={`Confirmar aplicação de ${formatIncomeMonth(month)}`}
        onClose={() => {
          if (!busy) {
            setConfirmOpen(false);
            setRepeat(false);
          }
        }}
      >
        <div className="grid gap-4">
          {repeat ? (
            <p role="alert" className="rounded-xl bg-warning-soft p-3 text-sm text-status-pending">
              Esta divisão já foi aplicada neste mês. Aplicar de novo cria novos lançamentos e duplica os valores.
            </p>
          ) : null}
          <ul className="grid gap-2">
            {plan?.lines
              .filter((line) => line.amountCents > 0)
              .map((line) => (
                <li key={line.sliceId} className="flex justify-between gap-3 text-sm">
                  <span>
                    {line.name} → {destinationLabel(line)}
                  </span>
                  <span className="font-semibold tabular-nums">{money(line.amountCents)}</span>
                </li>
              ))}
          </ul>
          <p className="flex justify-between border-t border-border pt-2 font-semibold">
            <span>Total</span>
            <span className="tabular-nums">{money(incomeCents)}</span>
          </p>
          <p className="text-sm text-muted-foreground">O app não movimenta dinheiro real. Isso só registra a divisão no seu controle.</p>
          <div className={formActionRowClassName}>
            <Button type="button" variant={repeat ? 'danger' : 'primary'} disabled={busy} onClick={() => void apply()}>
              {busy ? <Loader2 className="size-4 animate-spin" aria-hidden /> : null}
              {busy ? 'Aplicando…' : repeat ? 'Aplicar mesmo assim' : 'Confirmar'}
            </Button>
            <CancelActionButton
              disabled={busy}
              onClick={() => {
                setConfirmOpen(false);
                setRepeat(false);
              }}
            />
          </div>
        </div>
      </OverlayPanel>
    </div>
  );
}
