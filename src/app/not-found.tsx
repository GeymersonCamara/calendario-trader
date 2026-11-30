import Link from "next/link";

export default function NotFound() {
  return (
    <main className="flex flex-1 flex-col items-center justify-center px-4 text-center">
      <h1 className="text-xl font-semibold text-ink">Página não encontrada</h1>
      <Link href="/" className="mt-4 text-sm text-gold">
        Voltar ao início
      </Link>
    </main>
  );
}
