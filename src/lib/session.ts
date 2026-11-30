import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  readSession,
  SESSION_COOKIE,
  sessionCookieOptions,
  signSession,
} from "@/lib/session-token";

export async function setSession(userId: string, email: string) {
  const token = await signSession(userId, email);
  const jar = await cookies();
  jar.set(SESSION_COOKIE, token, sessionCookieOptions);
}

export async function clearSession() {
  const jar = await cookies();
  jar.delete(SESSION_COOKIE);
}

export async function getSession() {
  const jar = await cookies();
  return readSession(jar.get(SESSION_COOKIE)?.value);
}

export async function requireUserId() {
  const session = await getSession();
  if (!session) redirect("/login");
  return session.userId;
}
