import { fail, getUser } from "../../../../lib/auth";
import { db, tick } from "../../../../lib/store";

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  if (!getUser(req)) return fail(401, "Session expired");
  tick();
  const { id } = await params;
  const found = db().requests.find((r) => r.id === id);
  return found ? Response.json(found) : fail(404, "Request not found");
}
