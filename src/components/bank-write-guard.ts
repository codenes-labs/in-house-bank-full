export interface BankLoadState {
  ready: boolean;
  error: string | null;
}

/** Gravação recusada porque os dados da conta ainda não carregaram (ou falharam ao carregar). */
export class BankNotLoadedError extends Error {
  constructor() {
    super('Os dados da conta ainda não carregaram. Atualize a página e tente de novo.');
    this.name = 'BankNotLoadedError';
  }
}

/**
 * As telas gravam com `{ ...snapshot.settings, ... }`. Com o snapshot vazio (carregando ou falha de
 * carregamento) isso sobrescreveria as configurações salvas com valores em branco. Esta guarda fica
 * na camada comum e lê o estado na hora da chamada.
 */
export function guardBankWrites<Args extends unknown[], Result>(
  readState: () => BankLoadState,
  write: (...args: Args) => Promise<Result>,
): (...args: Args) => Promise<Result> {
  return async (...args) => {
    const state = readState();
    if (!state.ready || state.error) {
      throw new BankNotLoadedError();
    }
    return write(...args);
  };
}
