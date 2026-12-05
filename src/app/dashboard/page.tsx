import { Suspense } from "react";
import { connection } from "next/server";
import { redirect } from "next/navigation";
import { Dashboard } from "@/components/dashboard";
import { DashboardSkeleton } from "@/components/dashboard-skeleton";
import { LogoutButton } from "@/components/logout-button";
import { PartnerDashboard } from "@/components/partner-dashboard";
import { loadDashboard } from "@/lib/dashboard-data";

export const metadata = {
  title: "Painel",
};

export default function DashboardPage() {
  return (
    <Suspense fallback={<DashboardSkeleton />}>
      <DashboardContent />
    </Suspense>
  );
}

async function DashboardContent() {
  await connection();
  const result = await loadDashboard();
  if (result.status === "anonymous") redirect("/login");
  if (result.status === "missing") {
    return (
      <main className="mx-auto flex min-h-full max-w-md flex-1 flex-col items-center justify-center px-4 text-center">
        <h1 className="text-xl font-semibold text-ink">Conta não encontrada</h1>
        <p className="mt-2 text-sm text-muted">
          A sessão não corresponde a um usuário. Entre novamente.
        </p>
        <div className="mt-5">
          <LogoutButton />
        </div>
      </main>
    );
  }

  if (result.kind === "partner") {
    return (
      <PartnerDashboard key={result.earnings.email} earnings={result.earnings} trades={result.trades} />
    );
  }

  return <Dashboard key={result.data.email} {...result.data} />;
}
