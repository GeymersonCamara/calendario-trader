import { NextResponse, type NextRequest } from "next/server";
import { readSession, SESSION_COOKIE } from "@/lib/session-token";

const GUEST_ONLY = new Set(["/login", "/cadastro"]);

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const session = await readSession(request.cookies.get(SESSION_COOKIE)?.value);
  const authenticated = session !== null;
  const isDashboard = pathname === "/dashboard" || pathname.startsWith("/dashboard/");

  if ((pathname === "/" || isDashboard) && !authenticated) {
    return NextResponse.redirect(new URL("/login", request.url));
  }

  if (authenticated && (pathname === "/" || GUEST_ONLY.has(pathname))) {
    return NextResponse.redirect(new URL("/dashboard", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
