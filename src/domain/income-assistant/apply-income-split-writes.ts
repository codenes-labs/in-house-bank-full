import type { BankRepository } from '../../repositories/bank-repository';
import type { Settings } from '../models/settings';
import type { IncomeSplitOperations } from './build-income-split-operations';
import type { IncomeAssistantConfig } from './income-assistant-config';

/**
 * Falha ao gravar a divisão. `partial` = o registro já foi salvo e alguns lançamentos podem ter
 * entrado: repetir a aplicação duplicaria valores, então a tela deve travar e mandar conferir o extrato.
 */
export class IncomeSplitWriteError extends Error {
  constructor(
    readonly partial: boolean,
    readonly postedCount: number,
    readonly totalCount: number,
  ) {
    super(partial ? 'Aplicação parcial da divisão da renda.' : 'Nada foi lançado.');
    this.name = 'IncomeSplitWriteError';
  }
}

/**
 * Ordem: registro da aplicação (evita duplicar), entrada no Saldo livre, depois cada aporte.
 * `postedCount` conta lançamentos concluídos (Saldo livre = 1, cada caixinha = 1).
 */
export async function applyIncomeSplitWrites(
  repo: BankRepository,
  baseSettings: Settings,
  config: IncomeAssistantConfig,
  operations: IncomeSplitOperations,
): Promise<void> {
  const total = (operations.freeBalanceDeposit ? 1 : 0) + operations.cashBoxOperations.length;
  const withLog: Settings = { ...baseSettings, incomeAssistant: config };
  try {
    await repo.saveSettings(withLog);
  } catch {
    throw new IncomeSplitWriteError(false, 0, total);
  }
  let posted = 0;
  try {
    const deposit = operations.freeBalanceDeposit;
    if (deposit) {
      await repo.saveFreeBalanceDeposit(deposit, {
        ...withLog,
        freeBalanceCents: baseSettings.freeBalanceCents + deposit.amountCents,
      });
      posted += 1;
    }
    for (const operation of operations.cashBoxOperations) {
      await repo.saveCashBox(operation.cashBox);
      await repo.saveMovement(operation.movement);
      posted += 1;
    }
  } catch {
    throw new IncomeSplitWriteError(true, posted, total);
  }
}
