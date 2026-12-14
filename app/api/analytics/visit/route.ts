import { isIP } from "node:net";
import { db } from "../../../../lib/db";

function clientIp(headers: Headers) {
  const forwarded = headers.get("x-vercel-forwarded-for") ?? headers.get("x-forwarded-for");
  const candidate = forwarded?.split(",")[0]?.trim();
  return candidate && isIP(candidate) ? candidate : null;
}

export async function POST(request: Request) {
  const origin = request.headers.get("origin");
  const host = request.headers.get("host");
  if (!origin || !host) return Response.json({ error: "Invalid origin" }, { status: 403 });
  try {
    if (new URL(origin).host !== host) return Response.json({ error: "Invalid origin" }, { status: 403 });
  } catch {
    return Response.json({ error: "Invalid origin" }, { status: 403 });
  }

  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > 4096) return Response.json({ error: "Request too large" }, { status: 413 });

  let payload: unknown;
  try {
    payload = await request.json();
  } catch {
    return Response.json({ error: "Invalid request" }, { status: 400 });
  }
  if (!payload || typeof payload !== "object") return Response.json({ error: "Invalid request" }, { status: 400 });

  const data = payload as Record<string, unknown>;
  if (typeof data.visitorId !== "string" || !/^[0-9a-f-]{36}$/i.test(data.visitorId) ||
      typeof data.source !== "string" || data.source.length > 120 ||
      typeof data.path !== "string" || !data.path.startsWith("/") || data.path.length > 2048) {
    return Response.json({ error: "Invalid visit data" }, { status: 400 });
  }

  const source = data.source.replace(/[\u0000-\u001f\u007f]/g, "").trim().slice(0, 120);
  if (!source) return Response.json({ error: "Invalid source" }, { status: 400 });
  const path = new URL(data.path, "https://portfolio.invalid").pathname;
  if (path === "/admin" || path.startsWith("/admin/") || path.startsWith("/api/")) {
    return Response.json({ error: "Invalid path" }, { status: 400 });
  }
  const referrer = typeof data.referrer === "string" ? safeReferrer(data.referrer) : null;
  const ipAddress = clientIp(request.headers);
  const now = new Date();

  try {
    await db().portfolioVisitor.upsert({
      where: { visitorId: data.visitorId },
      create: { visitorId: data.visitorId, source, lastPath: path, referrer, ipAddress, firstSeenAt: now, lastSeenAt: now },
      update: { source, lastPath: path, referrer, ipAddress, lastSeenAt: now, visitCount: { increment: 1 } },
    });
  } catch {
    return Response.json({ error: "Analytics unavailable" }, { status: 503 });
  }

  return Response.json({ ok: true }, { status: 202 });
}

function safeReferrer(value: string) {
  try {
    return new URL(value).origin.slice(0, 255);
  } catch {
    return null;
  }
}
