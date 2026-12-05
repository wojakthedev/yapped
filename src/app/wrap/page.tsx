import type { Metadata } from "next";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { FollowWall } from "@/components/FollowWall";
import { WrapClient } from "@/components/WrapClient";
import { config, publicSiteUrl } from "@/lib/config";
import { UNLOCK_COOKIE } from "@/lib/gate";
import { followPassed, readSession } from "@/lib/session";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Your wrap", robots: { index: false } };

export default async function WrapPage({ searchParams }: { searchParams: Promise<{ demo?: string }> }) {
  const { demo } = await searchParams;
  const cfg = config();
  const isDemo = demo === "1" || demo === "lite";
  if (!isDemo) {
    const session = await readSession();
    if (!session) redirect("/start");
    if (!followPassed(session)) redirect("/start?status=not_following");
  }
  const locked = isDemo && (await cookies()).get(UNLOCK_COOKIE)?.value !== "1";
  return (
    <>
      <WrapClient demo={isDemo} lite={demo === "lite"} year={cfg.year} siteUrl={await publicSiteUrl()} />
      {locked && <FollowWall year={cfg.year} />}
    </>
  );
}
