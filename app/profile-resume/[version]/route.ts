import { db } from "../../../lib/db";

export async function GET(_request: Request, { params }: { params: Promise<{ version: string }> }) {
  const { version } = await params;
  if (!process.env.DATABASE_URL || !/^[a-f0-9]{64}$/.test(version)) {
    return new Response(null, { status: 404 });
  }

  const profile = await db().profile.findUnique({
    where: { id: 1, resumeVersion: version },
    select: { resume: true },
  });
  if (!profile?.resume) return new Response(null, { status: 404 });

  return new Response(Uint8Array.from(profile.resume), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": 'inline; filename="resume.pdf"',
      "Cache-Control": "public, max-age=86400, immutable",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
