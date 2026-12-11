import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { isAdmin } from "../../../../lib/admin-auth";
import { db } from "../../../../lib/db";
import BlogWorkspace from "../../blog-workspace";

export const metadata: Metadata = { title: "Edit blog", robots: { index: false, follow: false } };

export default async function EditBlogPage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ status?: string }>;
}) {
  if (!await isAdmin()) redirect("/admin");
  const [{ id }, { status }] = await Promise.all([params, searchParams]);
  const post = await db().blogPost.findUnique({
    where: { id },
    select: { id: true, title: true, slug: true, excerpt: true, content: true, tags: true, status: true },
  });
  if (!post) notFound();
  return <BlogWorkspace post={post} status={status} />;
}
