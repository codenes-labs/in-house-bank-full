import { money } from './ui';
import { InstallmentExtratoStatusFilter } from '../domain/installments/filter-installment-extrato';
import type {
  InstallmentExtratoSummary as Summary,
  InstallmentExtratoTotalItem,
  InstallmentExtratoTotalKey,
} from '../domain/installments/summarize-installment-extrato';

const DOT_CLASS: Record<InstallmentExtratoTotalKey, string> = {
  total: 'bg-primary-foreground',
  paid: 'bg-status-paid',
  pending: 'bg-status-pending',
  overdue: 'bg-status-overdue',
};

/** Cards do filtro de status escolhido ganham um anel (Pendentes inclui os atrasados). */
function isHighlighted(key: InstallmentExtratoTotalKey, filter: InstallmentExtratoStatusFilter): boolean {
  switch (filter) {
    case InstallmentExtratoStatusFilter.Paid:
      return key === 'paid';
    case InstallmentExtratoStatusFilter.Pending:
      return key === 'pending' || key === 'overdue';
    case InstallmentExtratoStatusFilter.Overdue:
      return key === 'overdue';
    default:
      return false;
  }
}

function SummaryCard({
  item,
  highlighted,
  className = '',
}: {
  item: InstallmentExtratoTotalItem;
  highlighted: boolean;
  className?: string;
}) {
  const isTotal = item.key === 'total';
  const tone = isTotal
    ? 'border-primary bg-primary text-primary-foreground'
    : 'border-border bg-card text-card-foreground';
  const ring = highlighted ? 'ring-2 ring-ring ring-offset-2 ring-offset-background' : '';
  return (
    <section
      className={`flex min-w-0 flex-col justify-between gap-3 rounded-xl border p-4 shadow-[var(--shadow-card)] ${tone} ${ring} ${className}`}
      aria-label={item.label}
      data-selected={highlighted ? 'true' : undefined}
    >
      <p className="flex items-center gap-2 text-sm font-medium opacity-90">
        <span aria-hidden className={`size-2 shrink-0 rounded-full ${DOT_CLASS[item.key]}`} />
        {item.label}
      </p>
      <p className="whitespace-nowrap text-base font-semibold tabular-nums min-[420px]:text-xl sm:text-2xl xl:text-xl min-[1600px]:text-2xl">{money(item.cents)}</p>
      <p className="text-xs opacity-90">
        {item.count} {item.count === 1 ? 'parcela' : 'parcelas'}
      </p>
    </section>
  );
}

/**
 * Resumo do período inteiro (filtro Todos), igual em qualquer filtro de status.
 * O filtro só muda a lista e o PDF; aqui ele apenas realça o card correspondente.
 */
export function InstallmentExtratoSummary({
  summary,
  registeredPlansCount,
  statusFilter,
}: {
  summary: Summary;
  registeredPlansCount: number;
  statusFilter: InstallmentExtratoStatusFilter;
}) {
  const [total, ...rest] = [summary.headline, ...summary.breakdown];
  return (
    <div className="grid grid-cols-2 gap-3 xl:grid-cols-5">
      <SummaryCard item={total} highlighted={false} className="col-span-2 xl:col-span-1" />
      {rest.map((item) => (
        <SummaryCard key={item.key} item={item} highlighted={isHighlighted(item.key, statusFilter)} />
      ))}
      <section
        className="flex min-w-0 flex-col justify-between gap-3 rounded-xl border border-border bg-card p-4 text-card-foreground shadow-[var(--shadow-card)]"
        aria-label="Parcelamentos registrados"
      >
        <p className="text-sm font-medium text-muted-foreground">Parcelamentos registrados</p>
        <p className="whitespace-nowrap text-base font-semibold tabular-nums min-[420px]:text-xl sm:text-2xl xl:text-xl min-[1600px]:text-2xl">{registeredPlansCount}</p>
        <p className="text-xs text-muted-foreground">
          {registeredPlansCount === 1 ? 'plano' : 'planos'} no período
        </p>
      </section>
    </div>
  );
}
