import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = token ? await verifySessionToken(token) : null;

  // Proteksi area Admin Pengelola
  if (pathname.startsWith("/admin")) {
    if (!session) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("role", "admin");
      loginUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(loginUrl);
    }
    if (session.role !== "admin") {
      return NextResponse.redirect(new URL("/?akses=ditolak", request.url));
    }
  }

  // Proteksi area Petugas Loket / Gate
  if (pathname.startsWith("/gate")) {
    if (!session) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("role", "petugas_gate");
      loginUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(loginUrl);
    }
    if (session.role !== "petugas_gate" && session.role !== "admin") {
      return NextResponse.redirect(new URL("/?akses=ditolak", request.url));
    }
  }

  // Proteksi area Pelanggan (Tiket Saya, Checkout, & Profil)
  if (
    pathname.startsWith("/tiket-saya") ||
    pathname.startsWith("/checkout") ||
    pathname.startsWith("/profil")
  ) {
    if (!session) {
      const loginUrl = new URL("/login", request.url);
      loginUrl.searchParams.set("role", "pelanggan");
      loginUrl.searchParams.set("redirect", pathname);
      return NextResponse.redirect(loginUrl);
    }
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/admin/:path*",
    "/gate/:path*",
    "/tiket-saya/:path*",
    "/checkout/:path*",
    "/profil/:path*",
  ],
};
