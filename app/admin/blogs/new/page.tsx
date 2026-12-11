import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { isAdmin } from "../../../../lib/admin-auth";
import BlogWorkspace from "../../blog-workspace";

export const metadata: Metadata = { title: "Write a blog", robots: { index: false, follow: false } };

export default async function NewBlogPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  if (!await isAdmin()) redirect("/admin");
  const { status } = await searchParams;
  return <BlogWorkspace status={status} />;
}
