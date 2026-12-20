import type { ReactNode } from 'react';
import { Card, Field, TextInput } from '../ui';
import type { IncomeSplitGoal } from '../../domain/income-assistant/income-split-goals';
import { ASSISTANT_NAV_LABEL } from '../../domain/navigation/assistant-nav-label';
import { AssistantGoalPicker } from './assistant-goal-picker';
import { AssistantStepHeader } from './assistant-step-header';

/** Faixa azul do topo: título, mês, passo 1 (renda) e passo 2 (objetivo). */
export function AssistantHero({
  monthSentence,
  incomeText,
  onIncomeChange,
  onIncomeBlur,
  incomeError,
  goals,
  goalId,
  onGoalChange,
  customMissing,
  notice,
}: {
  monthSentence: string;
  incomeText: string;
  onIncomeChange: (value: string) => void;
  onIncomeBlur: () => void;
  incomeError: boolean;
  goals: readonly IncomeSplitGoal[];
  goalId: string;
  onGoalChange: (goalId: string) => void;
  customMissing: boolean;
  notice?: ReactNode;
}) {
  return (
    <Card className="grid gap-5 border-primary/20 bg-brand-soft/60! p-5 sm:p-6">
      <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
        <div>
          <h1 className="text-3xl font-semibold text-foreground">{ASSISTANT_NAV_LABEL}</h1>
          <p className="mt-1 text-sm text-muted-foreground">Divida sua renda do mês entre saldo livre e caixinhas.</p>
        </div>
        <p className="text-sm text-foreground md:text-right">{monthSentence}</p>
      </div>

      <div className="grid gap-3">
        <AssistantStepHeader step={1} title="Quanto você recebeu?" />
        <div className="max-w-sm">
          <Field label="Renda líquida">
            <div className="relative">
              <span
                className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-xl font-semibold text-muted-foreground"
                aria-hidden
              >
                R$
              </span>
              <TextInput
                className="min-h-16 bg-card pl-14 text-2xl font-semibold tabular-nums sm:text-3xl"
                inputMode="numeric"
                placeholder="0,00"
                autoFocus={typeof window !== 'undefined' && window.matchMedia('(min-width: 1024px)').matches}
                value={incomeText}
                aria-describedby="assistant-income-help"
                onChange={(event) => onIncomeChange(event.target.value)}
                onBlur={onIncomeBlur}
              />
            </div>
          </Field>
        </div>
        <p id="assistant-income-help" className="text-sm text-muted-foreground">
          Valor que cai na conta depois dos descontos.
        </p>
        {incomeError ? (
          <p role="alert" className="text-sm text-destructive">
            Informe uma renda maior que zero.
          </p>
        ) : null}
      </div>

      <div className="grid gap-3">
        <AssistantStepHeader step={2} title="Qual o objetivo do mês?" />
        <AssistantGoalPicker goals={goals} value={goalId} onChange={onGoalChange} />
        {customMissing ? (
          <p className="rounded-xl bg-warning-soft p-3 text-sm text-status-pending">Você ainda não criou um objetivo personalizado.</p>
        ) : null}
        {notice}
      </div>
    </Card>
  );
}
