"use client";

import { logout } from "@/app/actions/auth";

export function LogoutButton() {
  return (
    <form action={logout}>
      <button
        type="submit"
        className="rounded-xl border border-line px-3 py-2 text-sm text-muted transition hover:border-white/20 hover:text-ink"
      >
        Sair
      </button>
    </form>
  );
}
