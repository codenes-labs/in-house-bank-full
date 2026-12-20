import type { BankRepository, BankSnapshot } from '../repositories/bank-repository';
import { createMemoryBankRepository } from '../repositories/memory-bank-repository';

/** Mesmo fluxo do BankProvider após mutação: grava e recarrega o snapshot. */
export async function runBankMutation(
  snapshot: BankSnapshot,
  isDemo: boolean,
  httpRepository: BankRepository,
  work: (repo: BankRepository) => Promise<void>,
): Promise<BankSnapshot> {
  const writer = isDemo ? createMemoryBankRepository(snapshot) : httpRepository;
  await work(writer);
  return writer.load();
}

/** Como `runBankMutation`, mas se o trabalho falhar recarrega o snapshot (o que já foi gravado aparece) e repassa o erro. */
export async function runBankMutationWithRecovery(
  snapshot: BankSnapshot,
  isDemo: boolean,
  httpRepository: BankRepository,
  work: (repo: BankRepository) => Promise<void>,
  onRecovered: (snapshot: BankSnapshot) => void,
): Promise<BankSnapshot> {
  try {
    return await runBankMutation(snapshot, isDemo, httpRepository, work);
  } catch (cause) {
    if (!isDemo) {
      try {
        onRecovered(await httpRepository.load());
      } catch {
        // sem rede: mantém o erro original
      }
    }
    throw cause;
  }
}
