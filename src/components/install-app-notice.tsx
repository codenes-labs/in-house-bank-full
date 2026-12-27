import { Share, X } from 'lucide-react';
import type { InstallNoticeKind } from '../domain/pwa/install-notice';
import { useInstallNotice } from '../pwa/use-install-notice';
import { Button } from './ui';

/** Visual conforme `docs/design/pwa-instalacao.md`. */
export function InstallNoticeView({
  kind,
  installing = false,
  onInstall,
  onDismiss,
}: {
  kind: InstallNoticeKind;
  installing?: boolean;
  onInstall: () => void;
  onDismiss: () => void;
}) {
  if (kind === 'none') {
    return null;
  }
  const isInstall = kind === 'install';
  return (
    <section
      className="relative mb-4 w-full min-w-0 overflow-hidden rounded-2xl border border-border bg-card p-4 pl-5 text-card-foreground shadow-[var(--shadow-card)] lg:max-w-[640px]"
      role="region"
      aria-label="Instalar aplicativo"
    >
      <span className="absolute inset-y-0 left-0 w-1 bg-brand" aria-hidden />
      <div className="flex items-start gap-3">
        <img src="/icons/icon-192.png" alt="" width={40} height={40} className="size-10 shrink-0 rounded-xl" />
        <div className="min-w-0 flex-1">
          <p className="text-sm font-semibold text-foreground">
            {isInstall ? 'Instalar o In House Bank' : 'Instale na tela inicial'}
          </p>
          {isInstall ? (
            <p className="text-sm text-muted-foreground">Abre direto da tela inicial, em tela cheia.</p>
          ) : (
            <p className="text-sm text-muted-foreground">
              Toque em Compartilhar <Share className="inline size-4 align-text-bottom text-brand" aria-hidden /> e depois em{' '}
              <span className="font-medium text-foreground">&quot;Adicionar à Tela de Início&quot;</span>.
            </p>
          )}
        </div>
        {isInstall ? null : (
          <button
            type="button"
            className="press -mr-2 -mt-2 inline-flex size-11 shrink-0 items-center justify-center rounded-lg text-muted-foreground focus-visible:outline-2 focus-visible:outline-ring"
            onClick={onDismiss}
            aria-label="Fechar dica de instalação"
          >
            <X className="size-5" aria-hidden />
          </button>
        )}
      </div>
      {isInstall ? (
        <div className="mt-3 flex justify-end gap-2">
          <Button type="button" variant="ghost" className="min-h-11" onClick={onDismiss}>
            Agora não
          </Button>
          <Button type="button" className="min-h-11" onClick={onInstall} disabled={installing}>
            {installing ? 'Abrindo…' : 'Instalar'}
          </Button>
        </div>
      ) : null}
    </section>
  );
}

export function InstallAppNotice() {
  const { kind, installing, install, dismiss } = useInstallNotice();
  return <InstallNoticeView kind={kind} installing={installing} onInstall={install} onDismiss={dismiss} />;
}
