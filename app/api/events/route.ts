import { fail, getUser } from "../../../lib/auth";
import { db, tick } from "../../../lib/store";

export async function GET(req: Request) {
  if (!getUser(req)) return fail(401, "Session expired");
  tick();
  const after = Number(new URL(req.url).searchParams.get("after")) || 0;
  return Response.json({ seq: db().seq, events: db().events.filter((e) => e.seq > after) });
}
