import Link from "next/link";
import { AuthForm } from "@/components/auth-form";
import { AuthShell } from "@/components/auth-shell";

export const metadata = {
  title: "Cadastro",
};

export default function RegisterPage() {
  return (
    <AuthShell
      title="Criar conta"
      subtitle="Diga como quer ser chamado, depois use e-mail e senha. O saldo da banca e o resultado de hoje são pedidos logo depois, só para você."
      footer={
        <>
          Já tem conta?{" "}
          <Link href="/login" className="font-medium text-gold hover:text-ink">
            Entrar
          </Link>
        </>
      }
    >
      <AuthForm mode="register" />
    </AuthShell>
  );
}
