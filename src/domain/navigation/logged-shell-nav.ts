import {
  DEFAULT_COMPANY_MENU_ACCESS,
  legacyCategoryFlag,
  MenuAccessCategory,
  type CompanyMenuAccess,
} from '../holding/company-menu-access';
import { isHoldingAdminEmail } from '../holding/holding-admin';
import { canProvisionHoldingCompanies, type HoldingProvisionerSession } from '../holding/holding-provision';
import { filterDesktopNavByMenuAccess, filterMobileNavByMenuAccess } from './filter-nav-by-menu-access';
import { ASSISTANT_NAV_LABEL, ASSISTANT_REPORT_LABEL, ASSISTANT_REPORT_ROUTE, ASSISTANT_ROUTE } from './assistant-nav-label';
import { EXTRATO_KIND_OPTIONS, ExtratoKind } from '../ledger/extrato-kind';

export interface ShellNavItem {
  to: string;
  label: string;
  shortLabel?: string;
}

export interface ShellNavGroup {
  title: string;
  items: ShellNavItem[];
}

export const RELATORIOS_PARCELAMENTO_PATH = '/relatorios/parcelamento';

export function relatoriosExtratoNavTo(kind: ExtratoKind): string {
  if (kind === ExtratoKind.Installments) {
    return RELATORIOS_PARCELAMENTO_PATH;
  }
  return `/relatorios/extrato?tipo=${encodeURIComponent(kind)}`;
}

export const RELATORIOS_EXTRATO_NAV_ITEMS: readonly ShellNavItem[] = EXTRATO_KIND_OPTIONS.map((option) => ({
  to: relatoriosExtratoNavTo(option.value),
  label: option.label,
}));

export const RELATORIOS_DESKTOP_NAV_ITEMS: readonly ShellNavItem[] = [
  ...RELATORIOS_EXTRATO_NAV_ITEMS,
  { to: ASSISTANT_REPORT_ROUTE, label: ASSISTANT_REPORT_LABEL },
  { to: '/relatorios/resumo', label: 'Resumo' },
];

export const HOLDING_DESKTOP_NAV_GROUP: ShellNavGroup = {
  title: 'Holding',
  items: [{ to: '/holding/empresas', label: 'Cadastro de empresas' }],
};

export function holdingDesktopNavGroupForUser(user: HoldingProvisionerSession): ShellNavGroup {
  const items: ShellNavItem[] = [...HOLDING_DESKTOP_NAV_GROUP.items];
  if (isHoldingAdminEmail(user.email)) {
    items.push({ to: '/holding/lista-espera', label: 'Lista de espera' });
  }
  return { title: 'Holding', items };
}

export const HOLDING_ROUTE_PREFIXES = ['/holding'] as const;

export const DESKTOP_NAV_GROUPS: readonly ShellNavGroup[] = [
  {
    title: 'Início',
    items: [{ to: '/inicio', label: 'Início' }],
  },
  {
    title: 'Patrimônio',
    items: [
      { to: '/financeiro', label: 'Financeiro' },
      { to: '/caixinhas', label: 'Caixinhas' },
      { to: '/parcelamentos', label: 'Parcelamentos' },
      { to: ASSISTANT_ROUTE, label: ASSISTANT_NAV_LABEL },
    ],
  },
  {
    title: 'Relatórios',
    items: [...RELATORIOS_DESKTOP_NAV_ITEMS],
  },
  {
    title: 'Conta',
    items: [{ to: '/configuracoes', label: 'Ajustes' }],
  },
];

export const MOBILE_BOTTOM_NAV: readonly ShellNavItem[] = [
  { to: '/inicio', label: 'Início' },
  { to: '/patrimonio', label: 'Patrimônio' },
  { to: '/relatorios', label: 'Relatórios' },
];

export function desktopNavGroupsForUser(
  user: (HoldingProvisionerSession & { menuAccess?: CompanyMenuAccess }) | undefined,
): readonly ShellNavGroup[] {
  if (!user) {
    return DESKTOP_NAV_GROUPS;
  }
  if (canProvisionHoldingCompanies(user)) {
    return [
      DESKTOP_NAV_GROUPS[0]!,
      DESKTOP_NAV_GROUPS[1]!,
      holdingDesktopNavGroupForUser(user),
      ...DESKTOP_NAV_GROUPS.slice(2),
    ];
  }
  const access = user.menuAccess ?? DEFAULT_COMPANY_MENU_ACCESS;
  return filterDesktopNavByMenuAccess(
    DESKTOP_NAV_GROUPS,
    access,
    legacyCategoryFlag(access, MenuAccessCategory.Holding) && user.holdingDelegate === true,
  );
}

export function mobileNavItemsForUser(
  user: (HoldingProvisionerSession & { menuAccess?: CompanyMenuAccess }) | undefined,
): readonly ShellNavItem[] {
  if (!user) {
    return MOBILE_BOTTOM_NAV;
  }
  if (canProvisionHoldingCompanies(user)) {
    return MOBILE_BOTTOM_NAV;
  }
  const access = user.menuAccess ?? DEFAULT_COMPANY_MENU_ACCESS;
  return filterMobileNavByMenuAccess(MOBILE_BOTTOM_NAV, access);
}

export const PATRIMONIO_ROUTE_PREFIXES = ['/patrimonio', '/financeiro', '/caixinhas', '/parcelamentos', ASSISTANT_ROUTE] as const;

export const RELATORIOS_ROUTE_PREFIXES = ['/relatorios'] as const;

export function relatoriosExtratoNavKind(navTo: string): ExtratoKind | null {
  if (navTo === RELATORIOS_PARCELAMENTO_PATH) {
    return ExtratoKind.Installments;
  }
  if (!navTo.startsWith('/relatorios/extrato')) {
    return null;
  }
  const tipo = new URL(navTo, 'https://inhouse.local').searchParams.get('tipo');
  if (!tipo) {
    return ExtratoKind.Installments;
  }
  const match = EXTRATO_KIND_OPTIONS.find((option) => option.value === tipo);
  return match?.value ?? null;
}

export function isRelatoriosExtratoNavActive(pathname: string, search: string, navTo: string): boolean {
  const targetKind = relatoriosExtratoNavKind(navTo);
  if (pathname === RELATORIOS_PARCELAMENTO_PATH) {
    return targetKind === ExtratoKind.Installments;
  }
  if (pathname !== '/relatorios/extrato') {
    return false;
  }
  const currentTipo = new URLSearchParams(search).get('tipo');
  const currentKind = parseExtratoKindFromSearch(currentTipo);
  return targetKind !== null && currentKind === targetKind;
}

function parseExtratoKindFromSearch(raw: string | null): ExtratoKind {
  const match = EXTRATO_KIND_OPTIONS.find((option) => option.value === raw);
  return match?.value ?? ExtratoKind.Installments;
}
