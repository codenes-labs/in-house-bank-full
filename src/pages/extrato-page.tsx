import { useMemo, useState } from 'react';
import { Navigate, useLocation, useSearchParams } from 'react-router-dom';
import { useAuth } from '../components/auth-context';
import { useBank } from '../components/bank-context';
import { CashBoxExtratoSummary } from '../components/cash-box-extrato-summary';
import { DueDateRangePicker } from '../components/due-date-range-picker';
import { FilterField } from '../components/filter-field';
import { InstallmentExtratoHistoryByMonth } from '../components/installment-extrato-history-by-month';
import { InstallmentExtratoSummary } from '../components/installment-extrato-summary';
import { LedgerHistoryByMonth } from '../components/ledger-history-by-month';
import { DownloadPdfActionButton } from '../components/standard-action-buttons';
import { Button, Card, EmptyState, SelectInput } from '../components/ui';
import { calendarMonthRangeForDate } from '../domain/calendar/calendar-month-range';
import { demoExtratoDefaultPeriod } from '../domain/demo/demo-finance-history-period';
import { effectiveTodayForPresentation } from '../domain/demo/demo-presentation-reference-date';
import {
  buildInstallmentExtratoLines,
} from '../domain/installments/build-installment-extrato';
import {
  countInstallmentPlansRegisteredInRange,
  filterInstallmentExtratoLines,
  groupInstallmentExtratoByStatusFilter,
  INSTALLMENT_EXTRATO_STATUS_FILTER_OPTIONS,
  InstallmentExtratoStatusFilter,
  parseInstallmentExtratoStatusFilter,
} from '../domain/installments/filter-installment-extrato';
import { summarizeInstallmentExtrato } from '../domain/installments/summarize-installment-extrato';
import {
  formatInstallmentDueDateRangeLabel,
  type InstallmentDueDateRange,
} from '../domain/installments/installment-due-date-range';
import { buildLedger, filterLedgerByExtratoKind } from '../domain/ledger/build-ledger';
import {
  ALL_CASH_BOXES,
  CASH_BOX_EXTRATO_TYPE_FILTER_OPTIONS,
  CashBoxExtratoTypeFilter,
  cashBoxHighlightedKey,
  filterCashBoxExtratoLines,
  parseCashBoxExtratoTypeFilter,
  summarizeCashBoxExtrato,
} from '../domain/ledger/cash-box-extrato';
import {
  FREE_BALANCE_EXTRATO_TYPE_FILTER_OPTIONS,
  FreeBalanceExtratoTypeFilter,
  filterFreeBalanceExtratoLines,
  freeBalanceHighlightedKey,
  parseFreeBalanceExtratoTypeFilter,
  summarizeFreeBalanceExtrato,
} from '../domain/ledger/free-balance-extrato';
import { filterLedgerLinesByDateRange } from '../domain/ledger/filter-ledger-lines-by-date-range';
import {
  EXTRATO_KIND_OPTIONS,
  ExtratoKind,
  parseExtratoKind,
  type ExtratoKind as ExtratoKindValue,
} from '../domain/ledger/extrato-kind';
import { groupLedgerLinesByMonth } from '../domain/ledger/group-ledger-lines-by-month';
import { buildCashBoxExtratoPdfFilename } from '../domain/pdf/build-cash-box-extrato-pdf-filename';
import { buildFreeBalanceExtratoPdfFilename } from '../domain/pdf/build-free-balance-extrato-pdf-filename';
import { buildInstallmentExtratoPdfFilename } from '../domain/pdf/build-installment-extrato-pdf-filename';
import { downloadPdfBytes } from '../pdf/download-pdf-bytes';
import { generateCashBoxExtratoPdf } from '../pdf/generate-cash-box-extrato-pdf';
import { generateFreeBalanceExtratoPdf } from '../pdf/generate-free-balance-extrato-pdf';
import { generateInstallmentExtratoPdf } from '../pdf/generate-installment-extrato-pdf';
import { resolveExtratoPdfSettings } from '../pdf/resolve-extrato-pdf-settings';
import { RELATORIOS_PARCELAMENTO_PATH } from '../domain/navigation/logged-shell-nav';

type LedgerPeriodExtratoKind = typeof ExtratoKind.CashBox | typeof ExtratoKind.FreeBalance;
type PeriodExtratoKind = LedgerPeriodExtratoKind | typeof ExtratoKind.Installments;

function extratoKindLabel(kind: ExtratoKindValue): string {
  return EXTRATO_KIND_OPTIONS.find((option) => option.value === kind)?.label ?? 'Extrato';
}

function rangesEqual(left: InstallmentDueDateRange, right: InstallmentDueDateRange): boolean {
  return left.from === right.from && left.to === right.to;
}

function extratoPdfFilename(
  kind: PeriodExtratoKind,
  range: InstallmentDueDateRange,
  statusFilter: InstallmentExtratoStatusFilter,
  cashBox: { typeFilter: CashBoxExtratoTypeFilter; name: string | null },
  freeBalanceTypeFilter: FreeBalanceExtratoTypeFilter,
): string {
  if (kind === ExtratoKind.CashBox) {
    return buildCashBoxExtratoPdfFilename(range, cashBox.typeFilter, cashBox.name);
  }
  if (kind === ExtratoKind.FreeBalance) {
    return buildFreeBalanceExtratoPdfFilename(range, freeBalanceTypeFilter);
  }
  return buildInstallmentExtratoPdfFilename(range, statusFilter);
}

const KIND_HINTS: Record<ExtratoKind, string> = {
  [ExtratoKind.Payables]: 'Lançamentos de contas a pagar aparecerão aqui quando a área estiver ativa no Financeiro.',
  [ExtratoKind.Receivables]: 'Lançamentos de contas a receber aparecerão aqui quando a área estiver ativa no Financeiro.',
  [ExtratoKind.Installments]: 'Parcelas com vencimento ou pagamento no período selecionado.',
  [ExtratoKind.CashBox]: 'Movimentos de aporte e resgate das caixinhas.',
  [ExtratoKind.FreeBalance]: 'Entradas e saídas registradas do saldo livre.',
};

function usesPeriodFilter(kind: ExtratoKindValue): kind is PeriodExtratoKind {
  return (
    kind === ExtratoKind.CashBox || kind === ExtratoKind.FreeBalance || kind === ExtratoKind.Installments
  );
}

export function ExtratoPage() {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const onParcelamentoPath = location.pathname === RELATORIOS_PARCELAMENTO_PATH;
  const kind = onParcelamentoPath ? ExtratoKind.Installments : parseExtratoKind(searchParams.get('tipo'));
  if (!onParcelamentoPath && kind === ExtratoKind.Installments) {
    return <Navigate to={RELATORIOS_PARCELAMENTO_PATH} replace />;
  }
  return <ExtratoContent kind={kind} />;
}

function ExtratoContent({ kind }: { kind: ExtratoKindValue }) {
  const auth = useAuth();
  const bank = useBank();
  const isDemo = auth.session?.user.isDemo ?? false;
  const today = effectiveTodayForPresentation(isDemo);
  const periodFilter = usesPeriodFilter(kind);
  const [customRange, setCustomRange] = useState<InstallmentDueDateRange | null>(null);
  const [pdfBusy, setPdfBusy] = useState(false);
  const [statusFilter, setStatusFilter] = useState<InstallmentExtratoStatusFilter>(InstallmentExtratoStatusFilter.All);
  const [cashBoxTypeFilter, setCashBoxTypeFilter] = useState<CashBoxExtratoTypeFilter>(CashBoxExtratoTypeFilter.All);
  const [freeBalanceTypeFilter, setFreeBalanceTypeFilter] = useState<FreeBalanceExtratoTypeFilter>(
    FreeBalanceExtratoTypeFilter.All,
  );
  const [cashBoxFilter, setCashBoxFilter] = useState<string>(ALL_CASH_BOXES);
  const cashBoxes = bank.snapshot.cashBoxes;
  const selectedCashBox = cashBoxes.find((cashBox) => cashBox.id === cashBoxFilter) ?? null;
  const effectiveCashBoxId = selectedCashBox?.id ?? ALL_CASH_BOXES;

  const ledgerLinesForKind = useMemo(() => {
    const ledger = buildLedger({
      cashBoxes: bank.snapshot.cashBoxes,
      cashBoxMovements: bank.snapshot.cashBoxMovements,
      freeBalanceWithdrawals: bank.snapshot.freeBalanceWithdrawals,
      freeBalanceDeposits: bank.snapshot.freeBalanceDeposits,
    });
    return filterLedgerByExtratoKind(ledger, kind);
  }, [bank.snapshot, kind]);

  const installmentDateHints = useMemo(
    () =>
      bank.snapshot.installments.flatMap((item) =>
        item.paidDate ? [item.dueDate, item.paidDate] : [item.dueDate],
      ),
    [bank.snapshot.installments],
  );

  const defaultPeriodRange = useMemo(() => {
    if (isDemo && periodFilter) {
      const dates = kind === ExtratoKind.Installments ? installmentDateHints : ledgerLinesForKind.map((line) => line.date);
      return demoExtratoDefaultPeriod(dates, today);
    }
    return calendarMonthRangeForDate(today);
  }, [isDemo, installmentDateHints, kind, ledgerLinesForKind, periodFilter, today]);

  const activeRange = customRange ?? defaultPeriodRange;
  const showCustomClear =
    customRange !== null && !rangesEqual(customRange, defaultPeriodRange);

  const installmentExtrato = useMemo(() => {
    if (kind !== ExtratoKind.Installments) {
      return null;
    }
    const lines = buildInstallmentExtratoLines({
      plans: bank.snapshot.installmentPlans,
      installments: bank.snapshot.installments,
      range: activeRange,
      today,
    });
    const visibleLines = filterInstallmentExtratoLines(lines, statusFilter);
    return {
      lines: visibleLines,
      registeredPlansCount: countInstallmentPlansRegisteredInRange(bank.snapshot.installmentPlans, activeRange),
      groups: groupInstallmentExtratoByStatusFilter(visibleLines, statusFilter),
      summary: summarizeInstallmentExtrato(visibleLines, statusFilter),
      periodSummary: summarizeInstallmentExtrato(lines, InstallmentExtratoStatusFilter.All),
    };
  }, [activeRange, bank.snapshot.installmentPlans, bank.snapshot.installments, kind, statusFilter, today]);

  const periodLines = useMemo(() => {
    if (kind === ExtratoKind.Installments) {
      return [];
    }
    if (periodFilter) {
      return filterLedgerLinesByDateRange(ledgerLinesForKind, activeRange);
    }
    return ledgerLinesForKind;
  }, [activeRange, kind, ledgerLinesForKind, periodFilter]);

  const lines = useMemo(() => {
    if (kind === ExtratoKind.CashBox) {
      return filterCashBoxExtratoLines(periodLines, cashBoxTypeFilter, effectiveCashBoxId);
    }
    if (kind === ExtratoKind.FreeBalance) {
      return filterFreeBalanceExtratoLines(periodLines, freeBalanceTypeFilter);
    }
    return periodLines;
  }, [cashBoxTypeFilter, effectiveCashBoxId, freeBalanceTypeFilter, kind, periodLines]);

  /** Totais do período inteiro (cards da tela) e do que está listado (PDF). */
  const ledgerSummaries = useMemo(() => {
    if (kind === ExtratoKind.CashBox) {
      return {
        periodSummary: summarizeCashBoxExtrato(
          filterCashBoxExtratoLines(periodLines, CashBoxExtratoTypeFilter.All, effectiveCashBoxId),
          CashBoxExtratoTypeFilter.All,
        ),
        summary: summarizeCashBoxExtrato(lines, cashBoxTypeFilter),
        highlightedKey: cashBoxHighlightedKey(cashBoxTypeFilter),
      };
    }
    if (kind === ExtratoKind.FreeBalance) {
      return {
        periodSummary: summarizeFreeBalanceExtrato(periodLines, FreeBalanceExtratoTypeFilter.All),
        summary: summarizeFreeBalanceExtrato(lines, freeBalanceTypeFilter),
        highlightedKey: freeBalanceHighlightedKey(freeBalanceTypeFilter),
      };
    }
    return null;
  }, [cashBoxTypeFilter, effectiveCashBoxId, freeBalanceTypeFilter, kind, lines, periodLines]);

  const lineGroups = useMemo(
    () => (periodFilter && kind !== ExtratoKind.Installments ? groupLedgerLinesByMonth(lines) : []),
    [kind, lines, periodFilter],
  );

  const pdfDisabled =
    kind === ExtratoKind.Installments
      ? (installmentExtrato?.lines.length ?? 0) === 0
      : lines.length === 0;

  async function downloadExtrato() {
    if (!periodFilter) {
      return;
    }
    setPdfBusy(true);
    try {
      const pdfSettings = await resolveExtratoPdfSettings(bank.snapshot.settings);
      const bytes =
        kind === ExtratoKind.FreeBalance
          ? await generateFreeBalanceExtratoPdf({
              period: activeRange,
              typeFilterLabel:
                FREE_BALANCE_EXTRATO_TYPE_FILTER_OPTIONS.find((option) => option.value === freeBalanceTypeFilter)
                  ?.label ?? 'Todos',
              groups: lineGroups,
              summary: ledgerSummaries?.summary ?? summarizeFreeBalanceExtrato([], freeBalanceTypeFilter),
              settings: pdfSettings,
            })
          : kind === ExtratoKind.Installments
            ? await generateInstallmentExtratoPdf({
                period: activeRange,
                statusFilterLabel:
                  INSTALLMENT_EXTRATO_STATUS_FILTER_OPTIONS.find((option) => option.value === statusFilter)?.label ??
                  'Todos',
                groups: installmentExtrato?.groups ?? [],
                summary: installmentExtrato?.summary ?? summarizeInstallmentExtrato([], statusFilter),
                settings: pdfSettings,
              })
            : await generateCashBoxExtratoPdf({
                period: activeRange,
                typeFilterLabel:
                  CASH_BOX_EXTRATO_TYPE_FILTER_OPTIONS.find((option) => option.value === cashBoxTypeFilter)?.label ??
                  'Todos',
                cashBoxLabel: selectedCashBox?.name ?? 'Todas',
                groups: lineGroups,
                summary: ledgerSummaries?.summary ?? summarizeCashBoxExtrato([], cashBoxTypeFilter),
                settings: pdfSettings,
              });
      downloadPdfBytes(
        extratoPdfFilename(kind, activeRange, statusFilter, {
          typeFilter: cashBoxTypeFilter,
          name: selectedCashBox?.name ?? null,
        }, freeBalanceTypeFilter),
        bytes,
      );
    } finally {
      setPdfBusy(false);
    }
  }

  return (
    <div className="grid min-w-0 gap-4">
      <div className="grid gap-2">
        <h1 className="text-3xl font-semibold lg:hidden">{extratoKindLabel(kind)}</h1>
        {periodFilter ? (
          <div className="grid gap-2">
            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
              <FilterField label="Período" className="w-full sm:max-w-xs">
                <DueDateRangePicker
                  value={activeRange}
                  onChange={(next) => {
                    if (next) {
                      setCustomRange(next);
                    } else {
                      setCustomRange(null);
                    }
                  }}
                  placeholder={formatInstallmentDueDateRangeLabel(defaultPeriodRange)}
                  ariaLabel={`Período do extrato de ${extratoKindLabel(kind).toLowerCase()}`}
                />
              </FilterField>
              {kind === ExtratoKind.Installments ? (
                <FilterField label="Status" className="w-full sm:max-w-[12rem]">
                  <SelectInput
                    value={statusFilter}
                    onChange={(event) => setStatusFilter(parseInstallmentExtratoStatusFilter(event.target.value))}
                  >
                    {INSTALLMENT_EXTRATO_STATUS_FILTER_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </SelectInput>
                </FilterField>
              ) : null}
              {kind === ExtratoKind.CashBox ? (
                <FilterField label="Tipo" className="w-full sm:max-w-[12rem]">
                  <SelectInput
                    value={cashBoxTypeFilter}
                    onChange={(event) => setCashBoxTypeFilter(parseCashBoxExtratoTypeFilter(event.target.value))}
                  >
                    {CASH_BOX_EXTRATO_TYPE_FILTER_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </SelectInput>
                </FilterField>
              ) : null}
              {kind === ExtratoKind.FreeBalance ? (
                <FilterField label="Tipo" className="w-full sm:max-w-[12rem]">
                  <SelectInput
                    value={freeBalanceTypeFilter}
                    onChange={(event) => setFreeBalanceTypeFilter(parseFreeBalanceExtratoTypeFilter(event.target.value))}
                  >
                    {FREE_BALANCE_EXTRATO_TYPE_FILTER_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </SelectInput>
                </FilterField>
              ) : null}
              {kind === ExtratoKind.CashBox && cashBoxes.length >= 2 ? (
                <FilterField label="Caixinha" className="w-full sm:max-w-[14rem]">
                  <SelectInput value={effectiveCashBoxId} onChange={(event) => setCashBoxFilter(event.target.value)}>
                    <option value={ALL_CASH_BOXES}>Todas</option>
                    {cashBoxes.map((cashBox) => (
                      <option key={cashBox.id} value={cashBox.id}>
                        {cashBox.name}
                      </option>
                    ))}
                  </SelectInput>
                </FilterField>
              ) : null}
              <DownloadPdfActionButton
                label="Baixar extrato"
                busy={pdfBusy}
                disabled={pdfDisabled}
                onClick={() => void downloadExtrato()}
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
        ) : null}
      </div>
      {kind === ExtratoKind.Installments ? (
        <>
          {installmentExtrato ? <InstallmentExtratoSummary
              summary={installmentExtrato.periodSummary}
              statusFilter={statusFilter}
              registeredPlansCount={installmentExtrato.registeredPlansCount}
            /> : null}
          <Card className="grid min-w-0 gap-3 overflow-hidden">
            <h2 className="font-semibold">Histórico</h2>
            {installmentExtrato && installmentExtrato.lines.length > 0 ? (
              <InstallmentExtratoHistoryByMonth groups={installmentExtrato.groups} />
            ) : (
              <p className="text-sm text-muted-foreground">{KIND_HINTS[kind]}</p>
            )}
          </Card>
        </>
      ) : periodFilter ? (
        <>
        {ledgerSummaries ? (
          <CashBoxExtratoSummary
            summary={ledgerSummaries.periodSummary}
            highlightedKey={ledgerSummaries.highlightedKey}
          />
        ) : null}
        <Card className="grid min-w-0 gap-3 overflow-hidden">
          <h2 className="font-semibold">Histórico</h2>
          {lines.length === 0 ? (
            <p className="text-sm text-muted-foreground">{KIND_HINTS[kind]}</p>
          ) : (
            <LedgerHistoryByMonth groups={lineGroups} />
          )}
        </Card>
        </>
      ) : (
        <EmptyState title="Extrato em desenvolvimento" text={KIND_HINTS[kind]} />
      )}
    </div>
  );
}