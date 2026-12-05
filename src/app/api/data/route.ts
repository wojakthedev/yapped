import { config } from "@/lib/config";
import { userKey } from "@/lib/crypto";
import { json, sameOrigin } from "@/lib/http";
import { clearSession, readSession, sessionSecret } from "@/lib/session";
import { getStore } from "@/lib/store";
import { revokeToken } from "@/lib/x-api";

export const dynamic = "force-dynamic";

/** "Delete my data": removes cached stats and follow verification, revokes the token, clears cookies. */
export async function DELETE(req: Request) {
  if (!sameOrigin(req)) return json({ error: "forbidden" }, 403);
  const session = await readSession();
  if (session) {
    await getStore().deleteUser(await userKey(session.uid, sessionSecret()));
    if (session.tok) await revokeToken(config(), session.tok);
  }
  await clearSession();
  return json({ ok: true });
}
