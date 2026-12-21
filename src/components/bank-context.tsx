import { createContext, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type { AppDataBackup } from '../domain/models/app-data-backup';
import type { CashBox } from '../domain/models/cash-box';
import type { CashBoxMovement } from '../domain/models/cash-box-movement';
import type { FreeBalanceDeposit } from '../domain/models/free-balance-deposit';
import type { FreeBalanceWithdrawal } from '../domain/models/free-balance-withdrawal';
import type { Installment } from '../domain/models/installment';
import type { InstallmentPlan } from '../domain/models/installment-plan';
import type { Settings } from '../domain/models/settings';
import type { IncomeAssistantConfig } from '../domain/income-assistant/income-assistant-config';
import type { IncomeSplitOperations } from '../domain/income-assistant/build-income-split-operations';
import type { GeneratedInstallmentPlanBundle } from '../domain/quick-generator/create-installment-plan-from-generator';
import { createEmptySnapshot, type BankSnapshot } from '../repositories/bank-repository';
import { runBankMutation, runBankMutationWithRecovery } from './bank-context-run';
import { applyIncomeSplitWrites } from '../domain/income-assistant/apply-income-split-writes';
import { createHttpBankRepository } from '../repositories/http-bank-repository';
import type { BankRepository } from '../repositories/bank-repository';
import { useAuth } from './auth-context';
import { guardBankWrites } from './bank-write-guard';

interface BankContextValue {
  ready: boolean;
  error: string | null;
  snapshot: BankSnapshot;
  saveSettings: (settings: Settings) => Promise<void>;
  saveBundle: (bundle: GeneratedInstallmentPlanBundle) => Promise<void>;
  savePlan: (plan: InstallmentPlan) => Promise<void>;
  deletePlan: (planId: string) => Promise<void>;
  saveInstallment: (installment: Installment) => Promise<void>;
  deleteInstallment: (installmentId: string) => Promise<void>;
  saveCashBox: (cashBox: CashBox) => Promise<void>;
  deleteCashBox: (cashBoxId: string) => Promise<void>;
  saveMovement: (movement: CashBoxMovement) => Promise<void>;
  recordCashBoxMovement: (cashBox: CashBox, movement: CashBoxMovement) => Promise<void>;
  deleteMovement: (movementId: string) => Promise<void>;
  saveFreeBalanceDeposit: (deposit: FreeBalanceDeposit, settings: Settings) => Promise<void>;
  saveFreeBalanceWithdrawal: (withdrawal: FreeBalanceWithdrawal, settings: Settings) => Promise<void>;
  importBackup: (backup: AppDataBackup) => Promise<void>;
  /** Registra a divisão da renda: log primeiro (evita duplicar), depois Saldo livre e aportes. */
  applyIncomeSplit: (config: IncomeAssistantConfig, operations: IncomeSplitOperations) => Promise<void>;
}

const BankContext = createContext<BankContextValue | null>(null);

export function BankProvider({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  const isDemo = session?.user.isDemo ?? false;
  const [snapshot, setSnapshot] = useState<BankSnapshot>(createEmptySnapshot());
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const userId = session?.user.id ?? null;

  useEffect(() => {
    if (!userId) {
      setSnapshot(createEmptySnapshot());
      setReady(true);
      setError(null);
      return;
    }
    const repository = createHttpBankRepository();
    let active = true;
    setReady(false);
    void repository
      .load()
      .then((loaded) => {
        if (!active) {
          return;
        }
        setSnapshot(loaded);
        setError(null);
        setReady(true);
      })
      .catch((cause: unknown) => {
        if (!active) {
          return;
        }
        setError(cause instanceof Error ? cause.message : 'Não foi possível carregar os dados.');
        setReady(true);
      });
    return () => {
      active = false;
    };
  }, [userId]);

  const value = useMemo<BankContextValue>(() => {
    const repository: BankRepository | null = userId ? createHttpBankRepository() : null;

    const loadState = () => ({ ready, error });

    // Nenhuma gravação sai antes de o snapshot carregar (ou se o carregamento falhou): ver bank-write-guard.
    const run = guardBankWrites(loadState, async (work: (repo: BankRepository) => Promise<void>): Promise<void> => {
      if (!repository) {
        throw new Error('Entre na conta para salvar.');
      }
      setSnapshot(await runBankMutation(snapshot, isDemo, repository, work));
    });

    return {
      ready,
      error,
      snapshot,
      saveSettings: (settings) => run((repo) => repo.saveSettings(settings)),
      saveBundle: (bundle) =>
        run(async (repo) => {
          await repo.savePlan(bundle.plan);
          for (const installment of bundle.installments) {
            await repo.saveInstallment(installment);
          }
        }),
      savePlan: (plan) => run((repo) => repo.savePlan(plan)),
      deletePlan: (planId) => run((repo) => repo.deletePlan(planId)),
      saveInstallment: (installment) => run((repo) => repo.saveInstallment(installment)),
      deleteInstallment: (installmentId) => run((repo) => repo.deleteInstallment(installmentId)),
      saveCashBox: (cashBox) => run((repo) => repo.saveCashBox(cashBox)),
      deleteCashBox: (cashBoxId) => run((repo) => repo.deleteCashBox(cashBoxId)),
      saveMovement: (movement) => run((repo) => repo.saveMovement(movement)),
      recordCashBoxMovement: (cashBox, movement) =>
        run(async (repo) => {
          await repo.saveCashBox(cashBox);
          await repo.saveMovement(movement);
        }),
      deleteMovement: (movementId) => run((repo) => repo.deleteMovement(movementId)),
      saveFreeBalanceDeposit: (deposit, settings) =>
        run((repo) => repo.saveFreeBalanceDeposit(deposit, settings)),
      saveFreeBalanceWithdrawal: (withdrawal, settings) =>
        run((repo) => repo.saveFreeBalanceWithdrawal(withdrawal, settings)),
      importBackup: (backup) => run((repo) => repo.importBackup(backup)),
      applyIncomeSplit: guardBankWrites(loadState, async (config, operations) => {
        if (!repository) {
          throw new Error('Entre na conta para salvar.');
        }
        setSnapshot(
          await runBankMutationWithRecovery(
            snapshot,
            isDemo,
            repository,
            (repo) => applyIncomeSplitWrites(repo, snapshot.settings, config, operations),
            setSnapshot,
          ),
        );
      }),
    };
  }, [error, isDemo, ready, snapshot, userId]);

  return <BankContext.Provider value={value}>{children}</BankContext.Provider>;
}

export function useBank(): BankContextValue {
  const value = useContext(BankContext);
  if (!value) {
    throw new Error('useBank must be used inside BankProvider');
  }
  return value;
}
