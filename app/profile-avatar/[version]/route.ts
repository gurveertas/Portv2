import { db } from "../../../lib/db";

export async function GET(_request: Request, { params }: { params: Promise<{ version: string }> }) {
  const { version } = await params;
  if (!process.env.DATABASE_URL || !/^[a-f0-9]{64}$/.test(version)) {
    return new Response(null, { status: 404 });
  }

  const profile = await db().profile.findUnique({
    where: { id: 1, avatarVersion: version },
    select: { avatar: true },
  });
  if (!profile?.avatar) return new Response(null, { status: 404 });

  return new Response(Uint8Array.from(profile.avatar), {
    headers: {
      "Content-Type": "image/webp",
      "Cache-Control": "public, max-age=86400, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
