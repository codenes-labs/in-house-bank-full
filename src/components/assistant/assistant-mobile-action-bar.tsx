import { Button, money } from '../ui';

/** Barra fixa do celular (acima da navegação): total e Aplicar; bloqueado, mostra o motivo curto e rola até o passo 4. */
export function AssistantMobileActionBar({
  visible,
  totalCents,
  applyLabel,
  applyVariant,
  applyDisabled,
  blockLabel,
  onApply,
  onGoToSummary,
}: {
  visible: boolean;
  totalCents: number;
  applyLabel: string;
  applyVariant: 'primary' | 'soft';
  applyDisabled: boolean;
  blockLabel: string | null;
  onApply: () => void;
  onGoToSummary: () => void;
}) {
  if (!visible) {
    return null;
  }
  return (
    <div className="fixed inset-x-0 bottom-16 z-10 flex items-center gap-3 border-t border-border bg-background/95 p-3 backdrop-blur lg:hidden">
      <div className="min-w-0 flex-1">
        <p className="text-xs text-muted-foreground">Total</p>
        <p className="truncate font-semibold tabular-nums">{money(totalCents)}</p>
      </div>
      {blockLabel ? (
        <button
          type="button"
          className="inline-flex min-h-12 items-center rounded-lg bg-warning-soft px-4 text-sm font-semibold text-status-pending"
          onClick={onGoToSummary}
        >
          {blockLabel}
        </button>
      ) : (
        <Button type="button" variant={applyVariant} className="min-h-12" disabled={applyDisabled} onClick={onApply}>
          {applyLabel}
        </Button>
      )}
    </div>
  );
}
