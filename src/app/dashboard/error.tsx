"use client";

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <main className="mx-auto flex min-h-full max-w-lg flex-1 flex-col items-center justify-center px-4 text-center">
      <h1 className="text-xl font-semibold text-ink">Não foi possível carregar o calendário</h1>
      <p className="mt-3 text-sm leading-6 text-muted">
        Confira se o banco Neon está no ar e se as tabelas foram criadas com{" "}
        <code className="rounded bg-card px-1.5 py-0.5 text-ink">npm run db:push</code>.
      </p>
      {process.env.NODE_ENV === "development" ? (
        <p className="mt-3 text-sm text-loss">{error.message}</p>
      ) : null}
      <button
        type="button"
        onClick={reset}
        className="mt-6 rounded-xl bg-ink px-4 py-3 text-sm font-semibold text-canvas"
      >
        Tentar de novo
      </button>
    </main>
  );
}
