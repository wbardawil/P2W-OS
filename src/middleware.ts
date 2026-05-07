import NextAuth from "next-auth";
import { NextResponse } from "next/server";
import { authConfig } from "@/lib/auth.config";

const { auth } = NextAuth(authConfig);

export default auth((req) => {
  const { pathname } = req.nextUrl;
  const isAuthed = !!req.auth?.user;
  const protectedPath =
    pathname.startsWith("/strategies") ||
    pathname.startsWith("/api/strategies") ||
    pathname.startsWith("/api/coach");
  if (protectedPath && !isAuthed) {
    const url = req.nextUrl.clone();
    url.pathname = "/signin";
    url.searchParams.set("from", pathname);
    return NextResponse.redirect(url);
  }
  return NextResponse.next();
});

export const config = {
  matcher: ["/strategies/:path*", "/api/strategies/:path*", "/api/coach/:path*"],
};
