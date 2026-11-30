import Link from "next/link";
import { AuthForm } from "@/components/auth-form";
import { AuthShell } from "@/components/auth-shell";

export const metadata = {
  title: "Entrar",
};

export default function LoginPage() {
  return (
    <AuthShell
      title="Entrar"
      subtitle="Acesse seus resultados. Cada conta enxerga apenas os próprios lançamentos."
      footer={
        <>
          Não tem conta?{" "}
          <Link href="/cadastro" className="font-medium text-gold hover:text-ink">
            Cadastre-se
          </Link>
        </>
      }
    >
      <AuthForm mode="login" />
    </AuthShell>
  );
}
