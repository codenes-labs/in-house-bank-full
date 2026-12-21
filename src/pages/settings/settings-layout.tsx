import { Link, Outlet } from 'react-router-dom';

/** O carregamento dos dados da conta é garantido por `BankLoadGate`, no shell das rotas logadas. */
export function SettingsLayout() {
  return (
    <div className="grid gap-4">
      <Link to="/configuracoes" className="w-fit text-sm font-semibold text-primary lg:hidden">
        Voltar às configurações
      </Link>
      <Outlet />
    </div>
  );
}
