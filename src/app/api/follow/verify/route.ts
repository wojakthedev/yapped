import { resolveFollow } from "@/lib/follow";
import { clientIp, json, limit, sameOrigin } from "@/lib/http";
import { readSession, writeSession } from "@/lib/session";
import { XApiError } from "@/lib/x-api";

export const dynamic = "force-dynamic";

export async function POST(req: Request) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const session = await readSession();
  if (!session) return json({ error: "signed_out" }, 401);
  if (session.f === "ok" || session.f === "honor") return json({ status: session.f });
  if (!session.tok) return json({ error: "reconnect" }, 401);

  const limited =
    (await limit(`follow:ip:${clientIp(req)}`, 15, 3600)) ?? (await limit(`follow:user:${session.uid}`, 6, 3600));
  if (limited) return limited;

  try {
    const result = await resolveFollow(session.tok, session.uid, session.p.username);
    if (result === "capacity") return json({ error: "capacity" }, 503);
    await writeSession({ ...session, f: result, fAt: Date.now() });
    return json({ status: result });
  } catch (err) {
    if (err instanceof XApiError && err.code === "unauthorized") return json({ error: "reconnect" }, 401);
    return json({ error: "x_error" }, 502);
  }
}
