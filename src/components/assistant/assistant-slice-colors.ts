/** Cores por posição da fatia (tokens do tema, sem cor nova). */
export const ASSISTANT_SLICE_COLORS = ['bg-primary', 'bg-brand', 'bg-status-paid', 'bg-accent', 'bg-status-pending'] as const;

export function sliceColorClass(index: number): string {
  return ASSISTANT_SLICE_COLORS[index % ASSISTANT_SLICE_COLORS.length] ?? 'bg-primary';
}
