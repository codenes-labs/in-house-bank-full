import { destinationBadgeKind } from '../../domain/income-assistant/assistant-flow';
import type { IncomeSplitPlanLine } from '../../domain/income-assistant/build-income-split-plan';
import { formatPercentBp } from '../../domain/income-assistant/percent-bp';
import type { CashBox } from '../../domain/models/cash-box';
import { cx, money, SelectInput } from '../ui';
import { AssistantDestinationBadge } from './assistant-destination-badge';
import { sliceColorClass } from './assistant-slice-colors';

/** Card de uma fatia, com 3 zonas fixas: nome e valor, barra, destino (selo + seletor de caixinha). */
export function AssistantSliceRow({
  index,
  line,
  essentials,
  cashBoxes,
  cashBoxId,
  onChange,
  selectId,
}: {
  index: number;
  line: IncomeSplitPlanLine;
  essentials: boolean;
  cashBoxes: readonly CashBox[];
  cashBoxId: string;
  onChange: (cashBoxId: string) => void;
  selectId: string;
}) {
  const kind = destinationBadgeKind(line, essentials);
  const missing = kind === 'missing';
  const percent = formatPercentBp(line.percentBp);
  return (
    <li
      className={cx(
        'grid content-start gap-3 rounded-xl border p-4',
        essentials ? 'border-border bg-muted/30 sm:col-span-2' : 'border-border bg-card',
        missing ? 'border-status-pending/50 border-l-4 border-l-status-pending' : '',
      )}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="flex min-w-0 items-center gap-2 font-semibold">
            <span className={cx('size-3 shrink-0 rounded-full', sliceColorClass(index))} aria-hidden />
            <span className="min-w-0 break-words" title={line.name}>
              {line.name}
            </span>
          </p>
          <p className="text-sm text-muted-foreground">{percent} da renda</p>
        </div>
        <p className="text-xl font-semibold whitespace-nowrap tabular-nums">{money(line.amountCents)}</p>
      </div>
      <div
        role="progressbar"
        aria-label={`${line.name}: ${percent}`}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={line.percentBp / 100}
        className="h-2 w-full overflow-hidden rounded-full bg-muted"
      >
        <div className={cx('h-full', sliceColorClass(index))} style={{ width: `${line.percentBp / 100}%` }} />
      </div>
      <div className="grid gap-2">
        <div className="flex items-center justify-between gap-2">
          {essentials ? (
            <span className="text-sm font-medium">Destino</span>
          ) : (
            <label htmlFor={selectId} className="text-sm font-medium">
              Destino
              <span className="sr-only"> de {line.name}</span>
            </label>
          )}
          <AssistantDestinationBadge kind={kind} />
        </div>
        {essentials ? null : (
          <SelectInput id={selectId} className="min-h-11 w-full" value={cashBoxId} onChange={(event) => onChange(event.target.value)}>
            <option value="">Escolher caixinha…</option>
            {cashBoxes.map((box) => (
              <option key={box.id} value={box.id}>
                {box.name}
              </option>
            ))}
          </SelectInput>
        )}
      </div>
    </li>
  );
}
