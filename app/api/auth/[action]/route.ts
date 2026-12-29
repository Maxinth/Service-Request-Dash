import {
  ACCOUNTS,
  TTL_SECONDS,
  createSession,
  endSession,
  fail,
  getUser,
  sameOrigin,
} from "../../../../lib/auth";

type Ctx = { params: Promise<{ action: string }> };
const cookie = (value: string, maxAge: number) =>
  `sid=${value}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${maxAge}${process.env.NODE_ENV === "production" ? "; Secure" : ""}`;

export async function GET(req: Request, { params }: Ctx) {
  if ((await params).action !== "me") return fail(404, "Not found");
  const user = getUser(req);
  return user ? Response.json(user) : fail(401, "Session expired");
}
export async function POST(req: Request, { params }: Ctx) {
  const { action } = await params;
  if (!sameOrigin(req)) return fail(403, "Cross-origin request refused");
  if (action === "logout") {
    endSession(req);
    return Response.json(
      { ok: true },
      { headers: { "Set-Cookie": cookie("", 0) } },
    );
  }
  if (action !== "login") return fail(404, "Not found");
  const body = await req.json().catch(() => null);
  const email = body?.email,
    password = body?.password;
  const account =
    typeof email === "string" && Object.hasOwn(ACCOUNTS, email)
      ? ACCOUNTS[email]
      : undefined;
  if (!account || account.password !== password)
    return fail(401, "Wrong email or password");
  return Response.json(
    { name: account.name, role: account.role },
    { headers: { "Set-Cookie": cookie(createSession(account), TTL_SECONDS) } },
  );
}
