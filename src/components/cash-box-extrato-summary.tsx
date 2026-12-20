import { money } from './ui';
import {
  CashBoxExtratoTypeFilter,
  type CashBoxExtratoSummary as Summary,
  type CashBoxExtratoTotalItem,
  type CashBoxExtratoTotalKey,
} from '../domain/ledger/cash-box-extrato';

const DOT_CLASS: Record<CashBoxExtratoTotalKey, string> = {
  in: 'bg-status-paid',
  out: 'bg-status-pending',
  net: 'bg-primary-foreground',
};

/** O filtro de tipo escolhido ganha um anel no card correspondente. */
function isHighlighted(key: CashBoxExtratoTotalKey, filter: CashBoxExtratoTypeFilter): boolean {
  if (filter === CashBoxExtratoTypeFilter.Deposits) {
    return key === 'in';
  }
  if (filter === CashBoxExtratoTypeFilter.Withdrawals) {
    return key === 'out';
  }
  return false;
}

function SummaryCard({
  item,
  highlighted,
  className = '',
}: {
  item: CashBoxExtratoTotalItem;
  highlighted: boolean;
  className?: string;
}) {
  const isNet = item.key === 'net';
  const tone = isNet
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
      <p className="whitespace-nowrap text-xl font-semibold tabular-nums sm:text-2xl">{money(item.cents)}</p>
      <p className="text-xs opacity-90">
        {item.count} {item.count === 1 ? 'movimento' : 'movimentos'}
      </p>
    </section>
  );
}

/**
 * Resumo do período inteiro (filtro Todos), igual em qualquer filtro de tipo.
 * O filtro só muda a lista e o PDF; aqui ele apenas realça o card correspondente.
 */
export function CashBoxExtratoSummary({
  summary,
  typeFilter,
}: {
  summary: Summary;
  typeFilter: CashBoxExtratoTypeFilter;
}) {
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
      {summary.cards.map((item) => (
        <SummaryCard
          key={item.key}
          item={item}
          highlighted={isHighlighted(item.key, typeFilter)}
          className={item.key === 'net' ? 'col-span-2 lg:col-span-1' : ''}
        />
      ))}
    </div>
  );
}
