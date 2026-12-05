"use client";

import { useState, useTransition, type FormEvent } from "react";
import { login, register } from "@/app/actions/auth";

export function AuthForm({ mode }: { mode: "login" | "register" }) {
  const [displayName, setDisplayName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const isLogin = mode === "login";

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    startTransition(async () => {
      const action = isLogin ? login : register;
      const result = await action(isLogin ? { email, password } : { displayName, email, password });
      if (result && !result.ok) setError(result.message);
    });
  }

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-4">
      {isLogin ? null : (
        <div>
          <label htmlFor="display-name" className="mb-2 block text-sm text-muted">
            Como quer ser chamado
          </label>
          <input
            id="display-name"
            name="displayName"
            type="text"
            autoComplete="nickname"
            required
            maxLength={40}
            value={displayName}
            onChange={(event) => setDisplayName(event.target.value)}
            className="w-full rounded-xl border border-line bg-canvas-2 px-3.5 py-3 text-ink outline-none transition placeholder:text-faint focus:border-gold focus:ring-2 focus:ring-gold/30"
            placeholder="Seu nome ou apelido"
          />
        </div>
      )}
      <div>
        <label htmlFor="email" className="mb-2 block text-sm text-muted">
          E-mail
        </label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className="w-full rounded-xl border border-line bg-canvas-2 px-3.5 py-3 text-ink outline-none transition placeholder:text-faint focus:border-gold focus:ring-2 focus:ring-gold/30"
          placeholder="voce@email.com"
        />
      </div>
      <div>
        <label htmlFor="password" className="mb-2 block text-sm text-muted">
          Senha
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete={isLogin ? "current-password" : "new-password"}
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className="w-full rounded-xl border border-line bg-canvas-2 px-3.5 py-3 text-ink outline-none transition placeholder:text-faint focus:border-gold focus:ring-2 focus:ring-gold/30"
          placeholder="Mínimo de 8 caracteres"
        />
      </div>
      {error ? (
        <p role="alert" className="rounded-xl border border-loss/40 bg-loss/10 px-3 py-2 text-sm text-loss">
          {error}
        </p>
      ) : null}
      <button
        type="submit"
        disabled={pending}
        className="flex w-full items-center justify-center rounded-xl bg-ink px-4 py-3 text-sm font-semibold text-canvas transition hover:bg-white disabled:cursor-wait disabled:opacity-70"
      >
        {pending ? (isLogin ? "Entrando..." : "Criando conta...") : isLogin ? "Entrar" : "Criar conta"}
      </button>
    </form>
  );
}
