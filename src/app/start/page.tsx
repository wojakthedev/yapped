import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { FollowGate } from "@/components/FollowGate";
import { config } from "@/lib/config";
import { GATE_ERRORS, UNLOCK_COOKIE } from "@/lib/gate";
import { followPassed, readSession, sessionsEnabled } from "@/lib/session";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Unlock your wrap", robots: { index: false } };


export default async function StartPage({ searchParams }: { searchParams: Promise<{ status?: string; error?: string }> }) {
  const { status, error } = await searchParams;
  const session = await readSession();
  if (session && followPassed(session)) redirect("/wrap");
  const cfg = config();
  const err = GATE_ERRORS.find((e) => e === error) ?? null;
  return (
    <FollowGate
      year={cfg.year}
      owner={cfg.ownerUsername}
      configured={Boolean(cfg.clientId) && sessionsEnabled()}
      signedInAs={session ? { name: session.p.name, username: session.p.username, canRecheck: Boolean(session.tok) } : null}
      notFollowing={status === "not_following" || session?.f === "no"}
      error={err}
      unlocked={(await cookies()).get(UNLOCK_COOKIE)?.value === "1"}
    />
  );
}
