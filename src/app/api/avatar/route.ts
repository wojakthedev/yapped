// Same-origin proxy for X profile pictures so cards can be exported to PNG
// without tainting the canvas. Strictly limited to pbs.twimg.com profile images.

export const dynamic = "force-dynamic";

const MAX_BYTES = 2_000_000;

export async function GET(req: Request) {
  const raw = new URL(req.url).searchParams.get("u");
  let target: URL;
  try {
    target = new URL(raw ?? "");
  } catch {
    return new Response("Bad request", { status: 400 });
  }
  if (
    target.protocol !== "https:" ||
    target.hostname !== "pbs.twimg.com" ||
    !/^\/(profile_images|default_profile_images)\//.test(target.pathname) ||
    target.username ||
    target.password
  ) {
    return new Response("Forbidden", { status: 403 });
  }

  // Workers support only "follow" and "manual"; a redirect then fails the ok check below.
  const upstream = await fetch(target.toString(), { redirect: "manual" }).catch(() => null);
  const type = upstream?.headers.get("content-type") ?? "";
  if (!upstream?.ok || !type.startsWith("image/")) return new Response("Not found", { status: 404 });
  const body = await upstream.arrayBuffer();
  if (body.byteLength > MAX_BYTES) return new Response("Too large", { status: 413 });

  return new Response(body, {
    headers: {
      "Content-Type": type,
      "Cache-Control": "public, max-age=86400, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
