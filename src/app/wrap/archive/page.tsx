import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { ArchiveClient } from "@/components/ArchiveClient";
import { config, publicSiteUrl } from "@/lib/config";
import { followPassed, readSession } from "@/lib/session";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Your full wrap", robots: { index: false } };

export default async function ArchivePage() {
  const session = await readSession();
  if (!session) redirect("/start");
  if (!followPassed(session)) redirect("/start?status=not_following");
  const cfg = config();
  const p = session.p;
  return (
    <ArchiveClient
      // The archive is matched against this id in the browser, so only the signed-in user's own archive is accepted.
      uid={session.uid}
      profile={{ ...p, profile_image_url: p.profile_image_url ? `/api/avatar?u=${encodeURIComponent(p.profile_image_url)}` : undefined }}
      year={cfg.year}
      siteUrl={await publicSiteUrl()}
    />
  );
}
