import { ExtratoKind } from '../ledger/extrato-kind';
import { ASSISTANT_NAV_LABEL, ASSISTANT_REPORT_LABEL, ASSISTANT_REPORT_ROUTE, ASSISTANT_ROUTE } from './assistant-nav-label';

export type MenuAccessCatalogCategory = 'patrimonio' | 'holding' | 'relatorios' | 'conta';

export type MenuAccessRouteEntry = {
  to: string;
  label: string;
  category: MenuAccessCatalogCategory;
};

const EXTRATO_ROUTE_ENTRIES: MenuAccessRouteEntry[] = [
  { to: '/relatorios/parcelamento', label: 'Parcelamento', category: 'relatorios' },
  {
    to: `/relatorios/extrato?tipo=${ExtratoKind.Payables}`,
    label: 'Contas a pagar',
    category: 'relatorios',
  },
  {
    to: `/relatorios/extrato?tipo=${ExtratoKind.Receivables}`,
    label: 'Contas a receber',
    category: 'relatorios',
  },
  {
    to: `/relatorios/extrato?tipo=${ExtratoKind.CashBox}`,
    label: 'Caixinha',
    category: 'relatorios',
  },
  {
    to: `/relatorios/extrato?tipo=${ExtratoKind.FreeBalance}`,
    label: 'Saldo livre',
    category: 'relatorios',
  },
  { to: ASSISTANT_REPORT_ROUTE, label: ASSISTANT_REPORT_LABEL, category: 'relatorios' },
  { to: '/relatorios/resumo', label: 'Resumo', category: 'relatorios' },
];

export const MENU_ACCESS_ROUTE_DEFINITIONS: readonly MenuAccessRouteEntry[] = [
  { to: '/financeiro', label: 'Financeiro', category: 'patrimonio' },
  { to: '/caixinhas', label: 'Caixinhas', category: 'patrimonio' },
  { to: '/parcelamentos', label: 'Parcelamentos', category: 'patrimonio' },
  { to: ASSISTANT_ROUTE, label: ASSISTANT_NAV_LABEL, category: 'patrimonio' },
  ...EXTRATO_ROUTE_ENTRIES,
  { to: '/configuracoes', label: 'Ajustes', category: 'conta' },
  { to: '/holding/empresas', label: 'Cadastro de empresas', category: 'holding' },
];

export function menuAccessRoutesCatalog(): readonly MenuAccessRouteEntry[] {
  return MENU_ACCESS_ROUTE_DEFINITIONS;
}

export function routesForCategory(category: MenuAccessCatalogCategory): readonly string[] {
  return MENU_ACCESS_ROUTE_DEFINITIONS.filter((entry) => entry.category === category).map((entry) => entry.to);
}

export function buildDefaultMenuAccessRoutes(): Record<string, boolean> {
  const routes: Record<string, boolean> = { '/inicio': true };
  for (const entry of MENU_ACCESS_ROUTE_DEFINITIONS) {
    routes[entry.to] = entry.category !== 'holding';
  }
  return routes;
}

/** Todas as telas do menu (contas admin e demonstração). */
export function buildFullMenuAccessRoutes(): Record<string, boolean> {
  const routes: Record<string, boolean> = { '/inicio': true };
  for (const entry of MENU_ACCESS_ROUTE_DEFINITIONS) {
    routes[entry.to] = true;
  }
  return routes;
}