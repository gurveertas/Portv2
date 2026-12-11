import { unstable_cache } from "next/cache";
import type { BlogPost } from "../generated/prisma/client";
import { db } from "./db";
import { portfolioContentTag } from "./content";

export type PublicBlogPost = Pick<BlogPost, "id" | "title" | "slug" | "excerpt" | "content" | "tags" | "publishedAt" | "updatedAt">;

async function readPublishedBlogs() {
  return db().blogPost.findMany({
    where: { status: "PUBLISHED" },
    orderBy: [{ publishedAt: "desc" }, { updatedAt: "desc" }],
    select: { id: true, title: true, slug: true, excerpt: true, content: true, tags: true, publishedAt: true, updatedAt: true },
  });
}

export async function getPublishedBlogs({ cached = false }: { cached?: boolean } = {}) {
  if (!process.env.DATABASE_URL) return [];
  try {
    if (!cached) return await readPublishedBlogs();
    return await unstable_cache(readPublishedBlogs, ["published-blogs"], {
      tags: [portfolioContentTag],
      revalidate: 600,
    })();
  } catch {
    return [];
  }
}

export async function getBlogBySlug(slug: string) {
  if (!process.env.DATABASE_URL) return null;
  return db().blogPost.findFirst({
    where: { slug, status: "PUBLISHED" },
    select: { id: true, title: true, slug: true, excerpt: true, tags: true, publishedAt: true, updatedAt: true, content: true },
  });
}
