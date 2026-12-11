"use server";

import { revalidatePath, updateTag } from "next/cache";
import { redirect } from "next/navigation";
import type { BlogStatus, EntryKind } from "../../generated/prisma/client";
import { beginSession, endSession, isAdmin } from "../../lib/admin-auth";
import { portfolioContentTag, sections } from "../../lib/content";
import { db } from "../../lib/db";
import { prepareAvatar } from "../../lib/profile-avatar";
import { techCategory, techColor } from "../../lib/tech-stack";
import { parseDemoVideo } from "../../lib/demo-video";
import { parseSocialLink, socialPlatforms } from "../../lib/social-links";
import { createHash } from "node:crypto";
import { slugify } from "../../lib/markdown";

function field(data: FormData, name: string, max: number, required = false) {
  const raw = data.get(name);
  const value = typeof raw === "string" ? raw.trim() : "";
  if (value.length > max || (required && !value)) redirect("/admin?status=invalid");
  return value;
}

function optionalLink(data: FormData, name: string) {
  const value = field(data, name, 2048);
  if (!value) return null;
  const url = URL.parse(value);
  if (!url || !["https:", "http:"].includes(url.protocol)) {
    redirect("/admin?status=invalid");
  }
  return url.href;
}

function projectDetails(data: FormData) {
  const videoInput = field(data, "demoVideoUrl", 2048);
  const video = parseDemoVideo(videoInput);
  if (videoInput && !video) redirect("/admin?status=video");

  const tags = field(data, "technologies", 500).split(",").map((tag) => tag.trim().replace(/\s+/g, " ")).filter(Boolean);
  const technologies = [...new Map(tags.map((tag) => [tag.toLowerCase(), tag])).values()];
  if (technologies.length > 16 || technologies.some((tag) => tag.length > 48)) {
    redirect("/admin?status=technologies");
  }

  return {
    demoVideoUrl: video?.url ?? null,
    featured: data.get("featured") === "on",
    technologies,
    codeUrl: optionalLink(data, "codeUrl"),
  };
}

function selectedTechColor(data: FormData) {
  const value = field(data, "color", 20, true);
  const color = techColor(value);
  if (color !== value) redirect("/admin?status=invalid");
  return color;
}

function saved() {
  updateTag(portfolioContentTag);
  revalidatePath("/");
  revalidatePath("/admin");
  redirect("/admin?status=saved");
}

async function requireAdmin() {
  if (!await isAdmin()) redirect("/admin");
}

export async function login(data: FormData) {
  const key = data.get("accessKey");
  if (typeof key !== "string" || !await beginSession(key)) redirect("/admin?status=login");
  redirect("/admin");
}

export async function logout() {
  await endSession();
  redirect("/admin");
}

export async function saveProfile(data: FormData) {
  await requireAdmin();
  const name = field(data, "name", 100, true).replace(/\s+/g, " ");
  const bio = field(data, "bio", 1200);
  const email = field(data, "email", 254);
  if (email && !/^[\w.+%-]+@[\w.-]+\.[a-z]{2,}$/i.test(email)) redirect("/admin?status=invalid");

  const socialLinks: Record<string, string> = {};
  for (const platform of socialPlatforms) {
    const value = field(data, platform.key, 2048);
    if (!value) continue;
    const href = parseSocialLink(platform, value);
    if (!href) redirect("/admin?status=social");
    socialLinks[platform.key] = href;
  }
  const file = data.get("avatar");
  const avatar = file instanceof File && file.size > 0 ? await prepareAvatar(file) : undefined;
  if (avatar === null) redirect("/admin?status=avatar");

  const resumeFile = data.get("resume");
  let resume: { resume: Uint8Array<ArrayBuffer>; resumeVersion: string } | { resume: null; resumeVersion: null } | undefined;
  if (resumeFile instanceof File && resumeFile.size > 0) {
    if (resumeFile.size > 4 * 1024 * 1024) redirect("/admin?status=resume-size");
    const bytes = new Uint8Array(await resumeFile.arrayBuffer());
    if (String.fromCharCode(...bytes.subarray(0, 5)) !== "%PDF-") redirect("/admin?status=resume-file");
    resume = { resume: bytes, resumeVersion: createHash("sha256").update(bytes).digest("hex") };
  } else if (data.get("removeResume") === "on") {
    resume = { resume: null, resumeVersion: null };
  }

  const profile = {
    name, bio, email, ...avatar, ...resume,
    ...(socialPlatforms.some(({ key }) => data.has(key)) ? { socialLinks } : {}),
  };
  await db().profile.upsert({ where: { id: 1 }, create: { id: 1, ...profile }, update: profile, select: { id: true } });
  saved();
}

export async function saveEntry(data: FormData) {
  await requireAdmin();
  const id = field(data, "id", 40);
  const kind = field(data, "kind", 16, true);
  if (!Object.hasOwn(sections, kind)) redirect("/admin?status=invalid");

  const title = field(data, "title", 120, true);
  if (kind === "TECH") {
    const category = techCategory(field(data, "category", 60, true));
    const color = selectedTechColor(data);
    if (id) {
      const result = await db().entry.updateMany({ where: { id, kind: "TECH" }, data: { title, category, color } });
      if (!result.count) redirect("/admin?status=missing");
    } else {
      await db().entry.create({ data: { kind, title, category, color, subtitle: "", description: "", url: "" } });
    }
    return saved();
  }

  if (kind === "FAQ") {
    const description = field(data, "description", 2000, true);
    const order = field(data, "position", 5, true);
    if (!/^\d{1,4}$/.test(order)) redirect("/admin?status=invalid");
    const entry = { kind: "FAQ" as const, title, subtitle: "", description, url: "", position: Number(order), category: null, color: null };
    if (id) {
      const result = await db().entry.updateMany({ where: { id, kind: "FAQ" }, data: entry });
      if (!result.count) redirect("/admin?status=missing");
    } else {
      await db().entry.create({ data: entry });
    }
    return saved();
  }

  const subtitle = field(data, "subtitle", 120);
  const description = field(data, "description", 1000);
  const url = optionalLink(data, "url");

  const order = field(data, "position", 5, true);
  if (!/^\d{1,4}$/.test(order)) redirect("/admin?status=invalid");

  const entry = {
    kind: kind as EntryKind, title, subtitle, description,
    category: kind === "TECH" ? techCategory(field(data, "category", 60)) : null,
    color: null,
    ...(kind === "PROJECT" ? projectDetails(data) : {}),
    url: url ?? "", position: Number(order),
  };
  if (id) {
    const result = await db().entry.updateMany({ where: { id }, data: entry });
    if (!result.count) redirect("/admin?status=missing");
  } else {
    await db().entry.create({ data: entry });
  }
  saved();
}

export async function deleteEntry(data: FormData) {
  await requireAdmin();
  const id = field(data, "id", 40, true);
  await db().entry.deleteMany({ where: { id } });
  saved();
}

function savedBlog(slug: string) {
  updateTag(portfolioContentTag);
  revalidatePath("/");
  revalidatePath("/blogs");
  revalidatePath("/blogs/" + slug);
  revalidatePath("/admin");
  redirect("/admin?status=blog-saved");
}

export async function saveBlog(data: FormData) {
  await requireAdmin();
  const id = field(data, "id", 40);
  const title = field(data, "title", 160, true);
  const requestedSlug = field(data, "slug", 180) || slugify(title);
  const slug = slugify(requestedSlug);
  if (!slug) redirect("/admin?status=blog-slug");
  const excerpt = field(data, "excerpt", 320);
  const content = field(data, "content", 100_000, true);
  const rawTags = field(data, "tags", 400).split(",").map((tag) => tag.trim().replace(/\s+/g, " ")).filter(Boolean);
  const tags = [...new Map(rawTags.map((tag) => [tag.toLowerCase(), tag])).values()];
  if (tags.length > 12 || tags.some((tag) => tag.length > 32)) redirect("/admin?status=blog-tags");
  const status: BlogStatus = data.get("status") === "PUBLISHED" ? "PUBLISHED" : "DRAFT";
  const client = db();
  const existing = id ? await client.blogPost.findUnique({ where: { id }, select: { id: true, publishedAt: true } }) : null;
  if (id && !existing) redirect("/admin?status=missing");
  const conflict = await client.blogPost.findFirst({ where: { slug, ...(id ? { id: { not: id } } : {}) }, select: { id: true } });
  if (conflict) redirect("/admin?status=blog-slug");
  const publishedAt = status === "PUBLISHED" ? existing?.publishedAt ?? new Date() : null;
  const blogData = { title, slug, excerpt, content, tags, status, publishedAt };
  if (id) await client.blogPost.update({ where: { id }, data: blogData });
  else await client.blogPost.create({ data: blogData });
  savedBlog(slug);
}

export async function deleteBlog(data: FormData) {
  await requireAdmin();
  const id = field(data, "id", 40, true);
  const blog = await db().blogPost.findUnique({ where: { id }, select: { slug: true } });
  if (!blog) redirect("/admin?status=missing");
  await db().blogPost.delete({ where: { id } });
  updateTag(portfolioContentTag);
  revalidatePath("/");
  revalidatePath("/blogs");
  revalidatePath("/blogs/" + blog.slug);
  revalidatePath("/admin");
  redirect("/admin?status=blog-saved");
}
