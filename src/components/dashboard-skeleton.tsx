export function DashboardSkeleton() {
  return (
    <div className="mx-auto w-full max-w-6xl flex-1 px-3 py-5 sm:px-6 sm:py-8">
      <div className="h-10 w-56 animate-pulse rounded-xl bg-card" />
      <div className="mt-5 grid gap-3 sm:grid-cols-3">
        <div className="h-24 animate-pulse rounded-2xl bg-card" />
        <div className="h-24 animate-pulse rounded-2xl bg-card" />
        <div className="h-24 animate-pulse rounded-2xl bg-card" />
      </div>
      <div className="mt-6 h-[32rem] animate-pulse rounded-2xl bg-card" />
      <p className="mt-4 text-sm text-muted">Carregando seus lançamentos...</p>
    </div>
  );
}
