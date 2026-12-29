import { fail, getUser } from "../../../lib/auth";
import { db, tick } from "../../../lib/store";

export async function GET(req: Request) {
  if (!getUser(req)) return fail(401, "Session expired");
  tick();
  return Response.json(db().providers);
}
