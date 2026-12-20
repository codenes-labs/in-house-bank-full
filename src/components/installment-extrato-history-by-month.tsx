import { Link } from 'react-router-dom';
import { InstallmentStatus } from '../domain/enums/installment-status';
import type { InstallmentExtratoMonthGroup } from '../domain/installments/build-installment-extrato';
import { formatInstallmentOrdinalPt } from '../domain/installments/format-installment-ordinal-pt';
import { installmentStatusLabel } from '../domain/installments/status-labels';
import { formatCalendarDateBr } from '../domain/pdf/format-calendar-date-br';
import { FinanceMovementList } from './finance-movement-row';
import { money, StatusPill } from './ui';

function statusTone(status: InstallmentStatus): 'paid' | 'overdue' | 'pending' {
  if (status === InstallmentStatus.Paid) {
    return 'paid';
  }
  if (status === InstallmentStatus.Overdue) {
    return 'overdue';
  }
  return 'pending';
}

export function InstallmentExtratoHistoryByMonth({ groups }: { groups: InstallmentExtratoMonthGroup[] }) {
  if (groups.length === 0) {
    return <p className="text-sm text-muted-foreground">Nenhuma parcela no período.</p>;
  }

  return (
    <div className="grid min-w-0 gap-4">
      {groups.map((group) => (
        <section key={group.yearMonth} className="grid min-w-0 gap-2">
          <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{group.label}</h3>
          <FinanceMovementList>
            {group.lines.map((line) => {
              const tone = statusTone(line.status);
              return (
                <li key={line.id} className="min-w-0">
                  <Link
                    to={`/parcelamentos/${line.planId}`}
                    className="grid w-full min-w-0 max-w-full grid-cols-[minmax(0,1fr)_6.5rem] items-center gap-x-2 gap-y-1.5 rounded-lg border border-border/70 bg-muted/35 px-3 py-2.5 transition-colors hover:bg-muted/55 sm:grid-cols-[minmax(0,1fr)_6.5rem_8rem] sm:gap-x-3 sm:gap-y-0"
                  >
                    <div className="col-start-1 row-span-2 row-start-1 min-w-0 overflow-hidden sm:row-span-1">
                      <p className="truncate text-sm font-medium leading-snug text-foreground">
                        {formatInstallmentOrdinalPt(line.installmentNumber)} · {line.borrowerName}
                      </p>
                      <p className="mt-0.5 text-xs text-muted-foreground sm:truncate">
                        <span className="block truncate sm:inline">Ref. {line.planReference}</span>
                        <span className="mx-1.5 hidden opacity-50 sm:inline">·</span>
                        <span className="block sm:inline">Venc. {formatCalendarDateBr(line.dueDate)}</span>
                      </p>
                    </div>
                    <span className="col-start-2 row-start-2 flex shrink-0 justify-center sm:row-start-1">
                      <StatusPill label={installmentStatusLabel(line.status)} tone={tone} className="w-full" />
                    </span>
                    <p className="col-start-2 row-start-1 shrink-0 whitespace-nowrap text-right text-sm font-semibold tabular-nums text-primary sm:col-start-3 sm:text-base">
                      {money(line.amountCents)}
                    </p>
                  </Link>
                </li>
              );
            })}
          </FinanceMovementList>
        </section>
      ))}
    </div>
  );
}