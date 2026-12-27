import { useState } from 'react';
import { Navigate, Outlet, Route, Routes, useLocation } from 'react-router-dom';
import { Button } from './components/ui';
import { AppShell } from './components/app-shell';
import { BankLoadGate } from './components/bank-load-gate';
import { useAuth } from './components/auth-context';
import { AuthPage } from './pages/auth-page';
import { ChangePasswordPage } from './pages/change-password-page';
import { CashBoxDetailPage } from './pages/cash-box-detail-page';
import { CashBoxesPage } from './pages/cash-boxes-page';
import { ExtratoPage } from './pages/extrato-page';
import { IncomeSplitReportPage } from './pages/income-split-report-page';
import { FinancialPage } from './pages/financial-page';
import { FreeBalancePage } from './pages/free-balance-page';
import { HomePage } from './pages/home-page';
import { InstallmentsPage } from './pages/installments-page';
import { GeradorCarnePage } from './pages/gerador-carne-page';
import { GerarCarneFerramentaPage } from './pages/ferramentas/gerar-carne-page';
import { OrganizadorFinanceiroPage } from './pages/ferramentas/organizador-financeiro-page';
import { HoldingWaitlistPage } from './pages/holding/holding-waitlist-page';
import { WaitlistPage } from './pages/waitlist-page';
import { CookieConsentBanner } from './components/cookie-consent-banner';
import { LandingPage } from './pages/landing-page';
import { PatrimonioPage } from './pages/patrimonio-page';
import { PlanDetailPage } from './pages/plan-detail-page';
import { NewInstallmentPage } from './pages/new-installment-page';
import { RelatoriosLayout } from './pages/relatorios-layout';
import { RelatoriosPage } from './pages/relatorios-page';
import { ReportsPage } from './pages/reports-page';
import { SettingsAccountPage } from './pages/settings/settings-account-page';
import { AssistantPage } from './pages/assistant-page';
import { SettingsAssistantPage } from './pages/settings/settings-assistant-page';
import { SettingsBackupPage } from './pages/settings/settings-backup-page';
import { SettingsFinancialPage } from './pages/settings/settings-financial-page';
import { SettingsGeneralPage } from './pages/settings/settings-general-page';
import { SettingsUserPage } from './pages/settings/settings-user-page';
import { SettingsHubPage } from './pages/settings/settings-hub-page';
import { SettingsInstallmentsPage } from './pages/settings/settings-installments-page';
import { SettingsLayout } from './pages/settings/settings-layout';
import { AccountChangePasswordPage } from './pages/account-change-password-page';
import { DocsLayout } from './pages/docs/docs-layout';
import { DocsApiPage } from './pages/docs/docs-api-page';
import { DocsArchitecturePage } from './pages/docs/docs-architecture-page';
import { DocsCicdPage } from './pages/docs/docs-cicd-page';
import { DocsDatabasePage } from './pages/docs/docs-database-page';
import { DocsDeployPage } from './pages/docs/docs-deploy-page';
import { DocsOverviewPage } from './pages/docs/docs-overview-page';
import { DocsChangelogPage } from './pages/docs/docs-changelog-page';
import { DocsStackPage } from './pages/docs/docs-stack-page';
import { PrivacyPage, TermsPage } from './pages/legal-notice-page';
import { HoldingCompaniesPage } from './pages/holding/holding-companies-page';
import { HoldingNewCompanyPage } from './pages/holding/holding-new-company-page';
import { HoldingCompanyDetailPage } from './pages/holding/holding-company-detail-page';

function SessionUnavailable() {
  const { retrySession } = useAuth();
  const [retrying, setRetrying] = useState(false);
  return (
    <main className="mx-auto grid min-h-dvh max-w-md content-center gap-4 p-6">
      <h1 className="text-xl font-semibold text-foreground">Sem conexão</h1>
      <p role="alert" className="text-muted-foreground">
        Não foi possível falar com o servidor. Sua sessão continua guardada neste aparelho. Nenhum dado é mostrado nem
        gravado sem conexão.
      </p>
      <Button
        type="button"
        disabled={retrying}
        onClick={() => {
          setRetrying(true);
          void retrySession().finally(() => setRetrying(false));
        }}
      >
        {retrying ? 'Tentando…' : 'Tentar de novo'}
      </Button>
    </main>
  );
}

function ChangePasswordGate() {
  const { session, loading, configured, unavailable } = useAuth();
  if (loading) {
    return <p className="p-6">Carregando…</p>;
  }
  if (unavailable) {
    return <SessionUnavailable />;
  }
  if (!session || !configured) {
    return <Navigate to="/entrar" replace />;
  }
  if (!session.user.mustChangePassword) {
    return <Navigate to="/inicio" replace />;
  }
  return <ChangePasswordPage />;
}

function PrivateRoutes() {
  const { session, loading, configured, unavailable } = useAuth();
  const location = useLocation();
  if (loading) {
    return <p className="p-6">Carregando…</p>;
  }
  if (unavailable) {
    return <SessionUnavailable />;
  }
  if (!session || !configured) {
    return <Navigate to="/entrar" replace />;
  }
  if (session.user.mustChangePassword) {
    return <Navigate to="/alterar-senha" replace state={{ from: location.pathname }} />;
  }
  return (
    <AppShell>
      <BankLoadGate>
        <Outlet />
      </BankLoadGate>
    </AppShell>
  );
}

export default function App() {
  return (
    <>
    <CookieConsentBanner />
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/ferramentas/organizador" element={<OrganizadorFinanceiroPage />} />
      <Route path="/ferramentas/gerar-carne" element={<GerarCarneFerramentaPage />} />
      <Route path="/gerador-carne" element={<GeradorCarnePage />} />
      <Route path="/entrar" element={<AuthPage key="sign-in" mode="sign-in" />} />
      <Route path="/cadastro" element={<AuthPage key="sign-up" mode="sign-up" />} />
      <Route path="/recuperar-senha" element={<AuthPage key="recover" mode="recover" />} />
      <Route path="/docs" element={<DocsLayout />}>
        <Route index element={<DocsOverviewPage />} />
        <Route path="stack" element={<DocsStackPage />} />
        <Route path="arquitetura" element={<DocsArchitecturePage />} />
        <Route path="banco" element={<DocsDatabasePage />} />
        <Route path="ci-cd" element={<DocsCicdPage />} />
        <Route path="deploy" element={<DocsDeployPage />} />
        <Route path="api" element={<DocsApiPage />} />
        <Route path="changelog" element={<DocsChangelogPage />} />
      </Route>
      <Route path="/termos" element={<TermsPage />} />
      <Route path="/privacidade" element={<PrivacyPage />} />
      <Route path="/lista-espera" element={<WaitlistPage />} />
      <Route path="/alterar-senha" element={<ChangePasswordGate />} />
      <Route element={<PrivateRoutes />}>
        <Route path="/inicio" element={<HomePage />} />
        <Route path="/patrimonio" element={<PatrimonioPage />} />
        <Route path="/assistente" element={<AssistantPage />} />
        <Route path="/parcelamentos" element={<InstallmentsPage />} />
        <Route path="/parcelamentos/novo" element={<NewInstallmentPage />} />
        <Route path="/parcelamentos/:planId" element={<PlanDetailPage />} />
        <Route path="/caixinhas" element={<CashBoxesPage />} />
        <Route path="/caixinhas/:cashBoxId" element={<CashBoxDetailPage />} />
        <Route path="/financeiro" element={<FinancialPage />} />
        <Route path="/financeiro/saldo-livre" element={<FreeBalancePage />} />
        <Route path="/relatorios">
          <Route index element={<RelatoriosPage />} />
          <Route element={<RelatoriosLayout />}>
            <Route path="extrato" element={<ExtratoPage />} />
            <Route path="parcelamento" element={<ExtratoPage />} />
            <Route path="divisoes" element={<IncomeSplitReportPage />} />
            <Route path="resumo" element={<ReportsPage />} />
          </Route>
        </Route>
        <Route path="/configuracoes">
          <Route index element={<SettingsHubPage />} />
          <Route element={<SettingsLayout />}>
            <Route path="usuario" element={<SettingsUserPage />} />
            <Route path="conta" element={<SettingsAccountPage />} />
            <Route path="parcelamentos" element={<SettingsInstallmentsPage />} />
            <Route path="assistente" element={<SettingsAssistantPage />} />
            <Route path="financeiro" element={<SettingsFinancialPage />} />
            <Route path="gerais" element={<SettingsGeneralPage />} />
            <Route path="backup" element={<SettingsBackupPage />} />
          </Route>
        </Route>
        <Route path="/holding/lista-espera" element={<HoldingWaitlistPage />} />
        <Route path="/holding/empresas" element={<HoldingCompaniesPage />} />
        <Route path="/holding/empresas/novo" element={<HoldingNewCompanyPage />} />
        <Route path="/holding/empresas/:companyId" element={<HoldingCompanyDetailPage />} />
        <Route path="/conta/alterar-senha" element={<AccountChangePasswordPage />} />
        <Route path="/mais" element={<Navigate to="/patrimonio" replace />} />
        <Route path="/a-receber" element={<Navigate to="/relatorios/extrato?tipo=RECEIVABLES" replace />} />
        <Route path="/a-pagar" element={<Navigate to="/relatorios/extrato?tipo=PAYABLES" replace />} />
        <Route path="/extrato" element={<Navigate to="/relatorios/parcelamento" replace />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
    </>
  );
}
