import { useRef, type KeyboardEvent } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, ChevronRight, Circle } from 'lucide-react';
import { goalPercentsText, shortGoalLabel } from '../../domain/income-assistant/assistant-flow';
import { CUSTOM_GOAL_ID, type IncomeSplitGoal } from '../../domain/income-assistant/income-split-goals';
import { formatPercentBp } from '../../domain/income-assistant/percent-bp';
import { ASSISTANT_SETTINGS_ROUTE } from '../../domain/navigation/assistant-nav-label';
import { cx } from '../ui';
import { AssistantStackedBar } from './assistant-parts';

const cardClass =
  'relative grid min-h-24 content-start gap-2 rounded-xl border bg-card p-4 text-left outline-none transition-colors focus-visible:ring-2 focus-visible:ring-ring';

/** Objetivos como cartões (radiogroup): setas trocam, mostra os percentuais de cada um. */
export function AssistantGoalPicker({
  goals,
  value,
  onChange,
}: {
  goals: readonly IncomeSplitGoal[];
  value: string;
  onChange: (goalId: string) => void;
}) {
  const refs = useRef<Record<string, HTMLButtonElement | null>>({});
  const hasCustom = goals.some((goal) => goal.id === CUSTOM_GOAL_ID);

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const forward = event.key === 'ArrowRight' || event.key === 'ArrowDown';
    const backward = event.key === 'ArrowLeft' || event.key === 'ArrowUp';
    if (!forward && !backward) {
      return;
    }
    event.preventDefault();
    const next = goals[(index + (forward ? 1 : -1) + goals.length) % goals.length];
    if (next) {
      onChange(next.id);
      refs.current[next.id]?.focus();
    }
  }

  return (
    <div role="radiogroup" aria-label="Objetivo do mês" className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
      {goals.map((goal, index) => {
        const selected = goal.id === value;
        return (
          <button
            key={goal.id}
            ref={(node) => {
              refs.current[goal.id] = node;
            }}
            type="button"
            role="radio"
            aria-checked={selected}
            tabIndex={selected ? 0 : -1}
            className={cx(
              cardClass,
              selected ? 'border-primary ring-2 ring-ring/25' : 'border-border hover:border-primary/40',
            )}
            onClick={() => onChange(goal.id)}
            onKeyDown={(event) => onKeyDown(event, index)}
          >
            <span className="flex items-start justify-between gap-2">
              <span className="min-w-0">
                <span className="block truncate font-semibold" title={goal.label}>
                  {shortGoalLabel(goal.label)}
                </span>
                {goal.id === CUSTOM_GOAL_ID ? <span className="block text-xs text-muted-foreground">Personalizado</span> : null}
              </span>
              {selected ? (
                <CheckCircle2 className="size-5 shrink-0 text-primary" aria-hidden />
              ) : (
                <Circle className="size-5 shrink-0 text-muted-foreground" aria-hidden />
              )}
            </span>
            <span className="text-sm text-muted-foreground tabular-nums">{goalPercentsText(goal).replaceAll('%', '')}</span>
            <AssistantStackedBar
              size="sm"
              decorative
              items={goal.slices.map((slice) => ({
                name: slice.name,
                percentBp: slice.percentBp,
                percentLabel: formatPercentBp(slice.percentBp),
              }))}
            />
          </button>
        );
      })}
      {!hasCustom ? (
        <Link
          to={`${ASSISTANT_SETTINGS_ROUTE}#personalizado`}
          className={cx(cardClass, 'border-dashed border-border hover:border-primary/40')}
        >
          <span className="flex items-start justify-between gap-2">
            <span className="font-semibold">Personalizado</span>
            <ChevronRight className="size-5 shrink-0 text-muted-foreground" aria-hidden />
          </span>
          <span className="text-sm text-muted-foreground">Crie em Ajustes</span>
          <span className="h-2 w-full rounded-full border border-dashed border-border" aria-hidden />
        </Link>
      ) : null}
    </div>
  );
}
