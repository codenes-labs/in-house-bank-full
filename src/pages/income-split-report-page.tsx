import { useMemo, useState } from 'react';
import { History } from 'lucide-react';
import { useAuth } from '../components/auth-context';
import { useBank } from '../components/bank-context';
import { DueDateRangePicker } from '../components/due-date-range-picker';
import { FilterField } from '../components/filter-field';
import { IncomeSplitReportItem } from '../components/assistant/income-split-report-item';
import { IncomeSplitReportSummary } from '../components/assistant/income-split-report-summary';
import { CreatePrimaryAction, DownloadPdfActionButton } from '../components/standard-action-buttons';
import { Button } from '../components/ui';
import {
  createEmptyIncomeAssistantConfig,
  type IncomeSplitApplication,
} from '../domain/income-assistant/income-assistant-config';
import { calendarMonthRangeForDate } from '../domain/calendar/calendar-month-range';
import { demoExtratoDefaultPeriod } from '../domain/demo/demo-finance-history-period';
import { effectiveTodayForPresentation } from '../domain/demo/demo-presentation-reference-date';
import {
  filterApplicationsByPeriod,
  groupApplicationsByMonth,
  monthDivisionOrder,
  summarizeApplications,
} from '../domain/income-assistant/income-history';
import {
  formatInstallmentDueDateRangeLabel,
  type InstallmentDueDateRange,
} from '../domain/installments/installment-due-date-range';
import { formatMonthLong } from '../domain/income-assistant/income-month';
import { resolveIncomeSplitGoals } from '../domain/income-assistant/income-split-goals';
import { ASSISTANT_REPORT_LABEL, ASSISTANT_ROUTE } from '../domain/navigation/assistant-nav-label';
import { buildIncomeSplitReportPdfFilename } from '../domain/pdf/build-income-split-report-pdf-filename';
import { downloadPdfBytes } from '../pdf/download-pdf-bytes';
import { generateIncomeSplitReportPdf } from '../pdf/generate-income-split-report-pdf';
import { resolveExtratoPdfSettings } from '../pdf/resolve-extrato-pdf-settings';

function rangesEqual(left: InstallmentDueDateRange, right: InstallmentDueDateRange): boolean {
  return left.from === right.from && left.to === right.to;
}

function capitalized(text: string): string {
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
}

function ReportSkeleton() {
  return (
    <div className="grid gap-4" aria-busy="true" aria-label="Carregando divisões">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[0, 1, 2, 3].map((item) => (
          <div key={item} className="h-24 animate-pulse rounded-xl bg-muted" />
        ))}
      </div>
      {[0, 1].map((item) => (
        <div key={item} className="h-32 animate-pulse rounded-xl bg-muted" />
      ))}
    </div>
  );
}

/** Relatório "Divisões": histórico das divisões de renda feitas no Assistente financeiro. */
export function IncomeSplitReportPage() {
  const auth = useAuth();
  const bank = useBank();
  const isDemo = auth.session?.user.isDemo ?? false;
  const today = effectiveTodayForPresentation(isDemo);
  const [customRange, setCustomRange] = useState<InstallmentDueDateRange | null>(null);
  const [pdfBusy, setPdfBusy] = useState(false);
  const config = bank.snapshot.settings.incomeAssistant ?? createEmptyIncomeAssistantConfig();
  const goals = resolveIncomeSplitGoals(config);
  const all = config.applications;
  const goalNameOf = (application: IncomeSplitApplication) =>
    application.goalLabel ?? goals.find((goal) => goal.id === application.goalId)?.label ?? 'Objetivo removido';

  const defaultPeriodRange = useMemo(
    () => (isDemo ? demoExtratoDefaultPeriod(all.map((item) => item.appliedOn), today) : calendarMonthRangeForDate(today)),
    [all, isDemo, today],
  );
  const activeRange = customRange ?? defaultPeriodRange;
  const showCustomClear = customRange !== null && !rangesEqual(customRange, defaultPeriodRange);

  const title = (
    <div className="grid gap-1">
      <h1 className="text-3xl font-semibold lg:hidden">{ASSISTANT_REPORT_LABEL}</h1>
      <p className="text-sm text-muted-foreground">Histórico das divisões de renda feitas no Assistente financeiro.</p>
    </div>
  );

  if (bank.error) {
    return (
      <div className="grid gap-4">
        {title}
        <div role="alert" className="grid gap-3 rounded-xl bg-danger-soft p-4">
          <p className="text-sm text-status-overdue">Não foi possível carregar as divisões.</p>
          <Button type="button" variant="soft" className="justify-self-start" onClick={() => window.location.reload()}>
            Tentar de novo
          </Button>
        </div>
      </div>
    );
  }
  if (!bank.ready) {
    return (
      <div className="grid gap-4">
        {title}
        <ReportSkeleton />
      </div>
    );
  }

  const cashBoxes = bank.snapshot.cashBoxes;

  if (all.length === 0) {
    return (
      <div className="grid gap-4">
        {title}
        <div className="grid justify-items-center gap-3 rounded-xl border border-dashed border-border bg-card px-4 py-10 text-center">
          <History className="size-8 text-muted-foreground" aria-hidden />
          <p className="text-lg font-semibold">Nenhuma divisão ainda</p>
          <p className="text-muted-foreground">Quando você aplicar uma divisão no Assistente financeiro, ela aparece aqui.</p>
          <CreatePrimaryAction label="Ir para o assistente" to={ASSISTANT_ROUTE} />
        </div>
      </div>
    );
  }

  const filtered = filterApplicationsByPeriod(all, activeRange);
  const summary = summarizeApplications(filtered);
  const groups = groupApplicationsByMonth(filtered);

  async function downloadReport() {
    setPdfBusy(true);
    try {
      const pdfSettings = await resolveExtratoPdfSettings(bank.snapshot.settings);
      const bytes = await generateIncomeSplitReportPdf({
        period: activeRange,
        groups,
        summary,
        goalNameOf,
        settings: pdfSettings,
      });
      downloadPdfBytes(buildIncomeSplitReportPdfFilename(activeRange), bytes);
    } finally {
      setPdfBusy(false);
    }
  }

  return (
    <div className="grid min-w-0 gap-4">
      {title}
      <div className="grid gap-2">
        <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
          <FilterField label="Período" className="w-full sm:max-w-xs">
            <DueDateRangePicker
              value={activeRange}
              onChange={(next) => setCustomRange(next ?? null)}
              placeholder={formatInstallmentDueDateRangeLabel(defaultPeriodRange)}
              ariaLabel="Período do extrato de divisões"
            />
          </FilterField>
          <DownloadPdfActionButton
            label="Baixar extrato"
            busy={pdfBusy}
            disabled={filtered.length === 0}
            onClick={() => void downloadReport()}
            className="min-h-10 w-full shrink-0 sm:w-auto"
          />
        </div>
        {showCustomClear ? (
          <Button
            type="button"
            variant="ghost"
            className="min-h-10 justify-self-start px-0 text-sm font-semibold text-primary"
            onClick={() => setCustomRange(null)}
          >
            Limpar filtro
          </Button>
        ) : null}
      </div>

      {filtered.length === 0 ? (
        <div className="grid justify-items-center gap-3 rounded-xl border border-dashed border-border bg-card px-4 py-10 text-center">
          <p className="text-lg font-semibold">Nenhuma divisão neste período.</p>
          <p className="text-muted-foreground">Escolha outro período para ver as divisões.</p>
        </div>
      ) : (
        <>
          <IncomeSplitReportSummary summary={summary} />
          <div className="grid gap-5">
            {groups.map((group) => (
              <section key={group.month} className="grid gap-3" aria-labelledby={`divisoes-${group.month}`}>
                <h2 id={`divisoes-${group.month}`} className="font-semibold">
                  {capitalized(formatMonthLong(group.month))}
                </h2>
                <ul className="grid gap-3">
                  {group.applications.map((application) => (
                    <IncomeSplitReportItem
                      key={application.id}
                      application={application}
                      order={monthDivisionOrder(all, application)}
                      goalName={goalNameOf(application)}
                      cashBoxes={cashBoxes}
                    />
                  ))}
                </ul>
              </section>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
