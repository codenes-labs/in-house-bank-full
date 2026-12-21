import type { ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { useBank } from './bank-context';
import { isBankLoadExemptPath } from './bank-load-exempt';
import { Button } from './ui';

/**
 * Portão único das rotas logadas. Formulários iniciam com o que está no snapshot (useState/defaultValue
 * só leem na 1ª renderização); montados antes do carregamento, mostrariam em branco o que já está salvo
 * e salvar apagaria os dados. Por isso nenhuma tela que lê o snapshot monta antes dele.
 */
export function BankLoadGate({ children }: { children: ReactNode }) {
  const bank = useBank();
  const { pathname } = useLocation();
  if (isBankLoadExemptPath(pathname)) {
    return <>{children}</>;
  }
  if (!bank.ready) {
    return (
      <div className="grid gap-3" aria-busy="true">
        {[0, 1, 2].map((item) => (
          <div key={item} className="h-28 animate-pulse rounded-xl bg-muted" />
        ))}
      </div>
    );
  }
  if (bank.error) {
    return (
      <div role="alert" className="grid gap-3 rounded-xl bg-danger-soft p-4">
        <p className="text-sm text-status-overdue">Não foi possível carregar os dados.</p>
        <Button type="button" variant="soft" onClick={() => window.location.reload()}>
          Tentar de novo
        </Button>
      </div>
    );
  }
  return <>{children}</>;
}
