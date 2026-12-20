import { Link } from 'react-router-dom';
import { AlertTriangle, CheckCircle2, ChevronRight } from 'lucide-react';
import { ASSISTANT_REPORT_ROUTE } from '../../domain/navigation/assistant-nav-label';
import type { IncomeSplitPlan } from '../../domain/income-assistant/build-income-split-plan';
import type { IncomeSplitGoal } from '../../domain/income-assistant/income-split-goals';
import { formatPercentBp } from '../../domain/income-assistant/percent-bp';
import { Button, Card, cx, money } from '../ui';
import { AssistantStepHeader } from './assistant-step-header';
import { AssistantStackedBar } from './assistant-parts';
import { sliceColorClass } from './assistant-slice-colors';

function destinationText(line: IncomeSplitPlan['lines'][number]): string {
  if (line.destination.kind === 'free-balance') {
    return 'Saldo livre';
  }
  return line.destination.kind === 'cash-box' ? line.destination.cashBoxName : 'Sem caixinha';
}

/** Passo 4, na coluna da direita (sem sticky): total, barra, legenda, uma linha de status e o botão Aplicar. */
export function AssistantSummaryCard({
  goal,
  plan,
  incomeCents,
  reason,
  hasMissingDestination,
  onFocusMissing,
  appliedOn,
  otherIncomeCents,
  applyLabel,
  applyVariant,
  applyDisabled,
  onApply,
  applyWrapRef,
  note,
}: {
  goal: IncomeSplitGoal;
  plan: IncomeSplitPlan;
  incomeCents: number;
  reason: string | null;
  hasMissingDestination: boolean;
  onFocusMissing: () => void;
  /** Data (`YYYY-MM-DD`) em que esta mesma renda já foi dividida no mês, se foi. */
  appliedOn: string | null;
  /** Valor de outra divisão já feita no mês, se houver. */
  otherIncomeCents: number | null;
  applyLabel: string;
  applyVariant: 'primary' | 'ghost';
  applyDisabled: boolean;
  onApply: () => void;
  applyWrapRef: (node: HTMLDivElement | null) => void;
  note: string;
}) {
  const filled = incomeCents > 0 && plan.lines.length > 0;
  return (
    <Card className="grid content-start gap-4 p-5">
      <AssistantStepHeader step={4} title="Revise e aplique" />
      <div className="grid gap-1 rounded-lg bg-primary p-4 text-primary-foreground">
        <p className="text-sm opacity-90">Total</p>
        <p className="text-3xl font-semibold tabular-nums">{money(filled ? incomeCents : 0)}</p>
      </div>
      <AssistantStackedBar
        size="lg"
        muted={!filled}
        decorative={!filled}
        items={(filled ? plan.lines : goal.slices).map((item) => ({
          name: item.name,
          percentBp: item.percentBp,
          percentLabel: formatPercentBp(item.percentBp),
        }))}
      />
      {filled ? (
        <ul className="grid gap-2">
          {plan.lines.map((line, index) => (
            <li key={line.sliceId} className="grid grid-cols-[auto_minmax(0,1fr)_auto] items-baseline gap-x-2 text-sm">
              <span className={cx('size-3 rounded-full', sliceColorClass(index))} aria-hidden />
              <span className="min-w-0">
                <span className="font-semibold">{line.name}</span>{' '}
                {line.destination.kind === 'missing' ? (
                  <span className="inline-flex items-center gap-1 font-semibold text-status-pending">
                    → <AlertTriangle className="size-3.5" aria-hidden /> Sem caixinha
                  </span>
                ) : (
                  <span className="text-muted-foreground">→ {destinationText(line)}</span>
                )}
              </span>
              <span className="font-semibold tabular-nums">{money(line.amountCents)}</span>
            </li>
          ))}
        </ul>
      ) : null}
      <div aria-live="polite" className="border-t border-border pt-3 text-sm" id="assistant-block-reason">
        {reason ? (
          <p className="flex items-start gap-2 text-status-pending">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>
              {reason}
              {hasMissingDestination ? (
                <>
                  {' '}
                  <button type="button" className="inline-flex min-h-10 items-center font-semibold text-primary underline underline-offset-2" onClick={onFocusMissing}>
                    Escolher agora
                  </button>
                </>
              ) : null}
            </span>
          </p>
        ) : appliedOn ? (
          <p className="flex items-start gap-2 rounded-lg bg-success-soft p-3 text-foreground">
            <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-status-paid" aria-hidden />
            <span>Esta renda já foi dividida em {appliedOn.split('-').reverse().join('/')}.</span>
          </p>
        ) : otherIncomeCents !== null ? (
          <p className="flex items-start gap-2 rounded-lg bg-warning-soft p-3 text-status-pending">
            <AlertTriangle className="mt-0.5 size-4 shrink-0" aria-hidden />
            <span>Já existe uma divisão de {money(otherIncomeCents)} neste mês. Esta seria outra.</span>
          </p>
        ) : (
          <p className="flex items-center gap-2 font-semibold text-status-paid">
            <CheckCircle2 className="size-4" aria-hidden /> Tudo pronto para aplicar.
          </p>
        )}
      </div>
      <div ref={applyWrapRef}>
        <Button
          type="button"
          variant={applyVariant}
          className="min-h-12 w-full"
          disabled={applyDisabled}
          aria-describedby="assistant-block-reason"
          onClick={onApply}
        >
          <CheckCircle2 className="size-5" aria-hidden /> {applyLabel}
        </Button>
      </div>
      <p className="text-xs text-muted-foreground">{note}</p>
      <div className="border-t border-border pt-3">
        <Link
          to={ASSISTANT_REPORT_ROUTE}
          className="inline-flex min-h-11 items-center gap-1 text-sm font-semibold text-primary hover:underline focus-visible:underline"
        >
          Ver relatório de divisões
          <ChevronRight className="size-4" aria-hidden />
        </Link>
      </div>
    </Card>
  );
}

export function AssistantExtratoLink() {
  return (
    <Link
      to="/relatorios/extrato"
      className="press inline-flex min-h-11 w-fit items-center rounded-lg bg-brand-soft px-4 font-semibold text-secondary-foreground"
    >
      Ver no extrato
    </Link>
  );
}
