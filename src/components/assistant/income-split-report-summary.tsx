import { Card, cx, money } from '../ui';
import { incomeSplitSummaryNote, type IncomeReportSummary } from '../../domain/income-assistant/income-history';

function SummaryCard({ label, value, hint, primary = false }: { label: string; value: string; hint?: string; primary?: boolean }) {
  return (
    <Card className={cx('grid content-start gap-1 p-4', primary ? 'bg-primary! text-primary-foreground' : '')}>
      <p className={cx('text-sm', primary ? 'opacity-90' : 'text-muted-foreground')}>{label}</p>
      <p className="text-lg font-semibold whitespace-nowrap sm:text-2xl tabular-nums">{value}</p>
      {hint ? <p className={cx('text-sm', primary ? 'opacity-90' : 'text-muted-foreground')}>{hint}</p> : null}
    </Card>
  );
}

/** Quatro cartões: divisões, total dividido, quanto ficou no Saldo livre e quanto foi para caixinhas. */
export function IncomeSplitReportSummary({ summary }: { summary: IncomeReportSummary }) {
  const note = incomeSplitSummaryNote(summary.withoutDetailCount);
  const plural = summary.count === 1 ? 'divisão' : 'divisões';
  return (
    <div className="grid gap-2">
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      <SummaryCard primary label="Divisões" value={String(summary.count)} />
      <SummaryCard label="Total dividido" value={money(summary.totalCents)} hint={`${summary.count} ${plural}`} />
      <SummaryCard label="No Saldo livre" value={money(summary.freeBalanceCents)} hint={`${summary.freeBalancePercent}%`} />
      <SummaryCard label="Nas caixinhas" value={money(summary.cashBoxCents)} hint={`${summary.cashBoxPercent}%`} />
    </div>
      {note ? <p className="text-sm text-muted-foreground">{note}</p> : null}
    </div>
  );
}
