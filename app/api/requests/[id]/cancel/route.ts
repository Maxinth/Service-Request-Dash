import { fail, getUser, sameOrigin } from "../../../../../lib/auth";
import { cancelRequest, tick } from "../../../../../lib/store";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const user = getUser(req);
  if (!user) return fail(401, "Session expired");
  if (user.role !== "admin" || !sameOrigin(req)) return fail(403, "You do not have permission to cancel requests");
  tick();
  const result = cancelRequest((await params).id);
  if (result.code === 404) return fail(404, "Request not found");
  if (result.code === 409) return fail(409, "Only pending requests can be cancelled");
  return Response.json(result.request);
}
