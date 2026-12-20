/** Cabeçalho de um card do assistente. Sem `step`, é um título simples (ex.: Registro). */
export function AssistantStepHeader({ step, title }: { step?: number; title: string }) {
  return (
    <div className="flex items-center gap-3">
      {step !== undefined ? (
        <span
          className="inline-flex size-7 shrink-0 items-center justify-center rounded-full bg-primary text-sm font-semibold text-primary-foreground"
          aria-hidden
        >
          {step}
        </span>
      ) : null}
      <h2 className="font-semibold">
        {step !== undefined ? <span className="sr-only">Passo {step}: </span> : null}
        {title}
      </h2>
    </div>
  );
}
