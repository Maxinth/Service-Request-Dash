import { NextResponse, type NextRequest } from "next/server";

// Redirect convenience only; every API route validates the session itself.
export function middleware(req: NextRequest) {
  return req.cookies.has("sid") ? NextResponse.next() : NextResponse.redirect(new URL("/login", req.url));
}
export const config = { matcher: ["/"] };
