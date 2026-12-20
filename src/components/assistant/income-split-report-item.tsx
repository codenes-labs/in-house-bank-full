import { Link } from 'react-router-dom';
import { Card, cx, money } from '../ui';
import type { IncomeSplitApplication } from '../../domain/income-assistant/income-assistant-config';
import type { CashBox } from '../../domain/models/cash-box';
import { destinationRouteFor } from '../../domain/income-assistant/assistant-flow';
import { AssistantStackedBar } from './assistant-parts';
import { sliceColorClass } from './assistant-slice-colors';

function brDate(date: string): string {
  return date.split('-').reverse().join('/');
}

/** `50/20/30` a partir dos valores guardados (soma das linhas = 100%). */
function splitLabel(application: IncomeSplitApplication): string | null {
  const lines = application.lines ?? [];
  const total = lines.reduce((sum, line) => sum + line.amountCents, 0);
  if (total <= 0) {
    return null;
  }
  return lines.map((line) => Math.round((line.amountCents * 100) / total)).join('/');
}

/** O rótulo guardado pode já trazer a proporção, como `Equilibrado (50/30/20)`: ela aparece à parte. */
function plainGoalName(name: string): string {
  return name.replace(/\s*\(\d+(?:[/·]\d+)*\)$/, '');
}

const linkClass = 'inline-flex min-h-10 items-center rounded-sm hover:underline focus-visible:underline focus-visible:ring-2 focus-visible:ring-ring';

/** Uma divisão no relatório: objetivo, data, total e para onde foi cada parte. */
export function IncomeSplitReportItem({
  application,
  goalName,
  cashBoxes,
  order = null,
}: {
  application: IncomeSplitApplication;
  goalName: string;
  cashBoxes: readonly CashBox[];
  /** Posição na ordem do mês (1 = a primeira), só quando há mais de uma divisão no mês. */
  order?: number | null;
}) {
  const split = splitLabel(application);
  const lines = application.lines ?? [];
  const lineTotal = lines.reduce((sum, line) => sum + line.amountCents, 0);
  return (
    <li>
      <Card className="grid gap-3 p-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-semibold break-words" title={goalName}>
              {split ? plainGoalName(goalName) : goalName}
              {split ? <span className="text-muted-foreground"> · {split}</span> : null}
            </p>
            <p className="text-sm text-muted-foreground">Aplicada em {brDate(application.appliedOn)}
              {order ? ` · ${order}ª divisão do mês` : ''}
            </p>
          </div>
          <p className="shrink-0 font-semibold whitespace-nowrap tabular-nums">{money(application.incomeCents)}</p>
        </div>
        {lines.length > 0 ? (
          <>
            <ul className="grid gap-1.5">
              {lines.map((line, index) => {
                const route = destinationRouteFor(line, cashBoxes);
                return (
                  <li key={`${index}-${line.name}-${line.destination}`} className="flex items-baseline gap-2 text-sm">
                    <span className={cx('size-2.5 shrink-0 self-center rounded-full', sliceColorClass(index))} aria-hidden />
                    <span className="min-w-0 flex-1 break-words">
                      {route ? (
                        <Link to={route} className={linkClass} title={line.destination}>
                          {line.destination}
                        </Link>
                      ) : (
                        <span title={line.destination}>{line.destination}</span>
                      )}
                    </span>
                    <span className="font-semibold whitespace-nowrap tabular-nums">{money(line.amountCents)}</span>
                  </li>
                );
              })}
            </ul>
            <AssistantStackedBar
              size="sm"
              items={lines.map((line) => ({
                name: `${line.name} · ${line.destination}`,
                percentBp: lineTotal > 0 ? Math.round((line.amountCents * 10000) / lineTotal) : 0,
                percentLabel: money(line.amountCents),
              }))}
            />
          </>
        ) : (
          <p className="text-sm text-muted-foreground italic">Detalhes não guardados neste registro antigo.</p>
        )}
      </Card>
    </li>
  );
}
