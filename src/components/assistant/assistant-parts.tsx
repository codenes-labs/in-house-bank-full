import { formatSplitSumMessage } from '../../domain/income-assistant/format-split-sum';
import { cx } from '../ui';
import { sliceColorClass } from './assistant-slice-colors';

export interface StackedBarItem {
  name: string;
  percentLabel: string;
  percentBp: number;
}

/** Barra empilhada com a proporção de cada fatia. `muted` = exemplo cinza (sem renda). */
export function AssistantStackedBar({
  items,
  size = 'md',
  muted = false,
  decorative = false,
}: {
  items: readonly StackedBarItem[];
  size?: 'sm' | 'md' | 'lg';
  muted?: boolean;
  decorative?: boolean;
}) {
  const label = items.map((item) => `${item.name} ${item.percentLabel}`).join(', ');
  return (
    <div
      className={cx(
        'flex w-full gap-0.5 overflow-hidden rounded-full bg-muted',
        size === 'sm' ? 'h-2' : size === 'md' ? 'h-3' : 'h-4',
      )}
      {...(decorative ? { 'aria-hidden': true } : { role: 'img', 'aria-label': `Divisão: ${label}` })}
    >
      {items.map((item, index) => (
        <div
          key={`${item.name}-${index}`}
          className={cx('h-full', muted ? 'bg-muted-foreground/25' : sliceColorClass(index))}
          style={{ width: `${item.percentBp / 100}%` }}
        />
      ))}
    </div>
  );
}

/** Soma dos percentuais do objetivo personalizado, com orientação para fechar 100%. */
export function SplitSumValidator({ totalPercent }: { totalPercent: number }) {
  const { tone, text } = formatSplitSumMessage(totalPercent);
  return (
    <div
      className={cx(
        'grid gap-2 rounded-xl border p-3',
        tone === 'ok' ? 'border-status-paid/40 bg-success-soft' : tone === 'missing' ? 'border-status-pending/40 bg-warning-soft' : 'border-status-overdue/40 bg-danger-soft',
      )}
    >
      <p
        className={cx('text-sm font-semibold', tone === 'ok' ? 'text-status-paid' : tone === 'missing' ? 'text-status-pending' : 'text-status-overdue')}
        aria-live="polite"
      >
        {text}
      </p>
      <div className="h-2 w-full overflow-hidden rounded-full bg-muted" aria-hidden>
        <div
          className={cx('h-full', tone === 'ok' ? 'bg-status-paid' : tone === 'missing' ? 'bg-status-pending' : 'bg-status-overdue')}
          style={{ width: `${Math.min(100, Math.max(0, totalPercent))}%` }}
        />
      </div>
    </div>
  );
}
