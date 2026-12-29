import { fail, getUser } from "../../../lib/auth";
import { listRequests, tick } from "../../../lib/store";

export async function GET(req: Request) {
  if (!getUser(req)) return fail(401, "Session expired");
  tick();
  return Response.json(listRequests(new URL(req.url).searchParams));
}
