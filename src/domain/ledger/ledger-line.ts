import type { CalendarDate } from '../models/calendar-date';
import type { ExtratoKind } from './extrato-kind';
import type { LedgerDirection } from './ledger-direction';

export interface LedgerLine {
  id: string;
  date: CalendarDate;
  label: string;
  amountCents: number;
  direction: LedgerDirection;
  kind: ExtratoKind;
  /** Só nas linhas de caixinha: qual caixinha e como ela se chamava no lançamento. */
  cashBoxId?: string;
  cashBoxName?: string;
  /** Ordem real do lançamento no mesmo dia. */
  recordedAt?: string;
}
