import { AlertTriangle, Lock } from 'lucide-react';
import type { DestinationBadgeKind } from '../../domain/income-assistant/assistant-flow';
import { StatusPill } from '../ui';

/** Selo do destino de uma fatia, sempre no mesmo lugar: texto + ícone, nunca só cor. */
export function AssistantDestinationBadge({ kind }: { kind: DestinationBadgeKind }) {
  if (kind === 'fixed') {
    return (
      <span className="inline-flex items-center gap-1.5">
        <Lock className="size-4 text-muted-foreground" aria-hidden />
        <StatusPill label="Saldo livre · Fixo" tone="neutral" />
      </span>
    );
  }
  if (kind === 'defined') {
    return <StatusPill label="Definido" tone="paid" />;
  }
  return (
    <span className="inline-flex items-center gap-1.5">
      <AlertTriangle className="size-4 text-status-pending" aria-hidden />
      <StatusPill label="Sem caixinha" tone="pending" />
    </span>
  );
}
