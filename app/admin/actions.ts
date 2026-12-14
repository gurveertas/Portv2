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
import { createHash, randomUUID } from "node:crypto";
import { slugify } from "../../lib/markdown";
import { sendSessionRequestEmails } from "../../lib/email-notifications";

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

export async function submitSessionRequest(data: FormData) {
  const honeypot = data.get("website");
  if (typeof honeypot === "string" && honeypot.trim()) redirect("/?session=sent#contact");

  const name = typeof data.get("name") === "string" ? String(data.get("name")).trim().replace(/\s+/g, " ") : "";
  const email = typeof data.get("email") === "string" ? String(data.get("email")).trim().toLowerCase() : "";
  const topic = typeof data.get("topic") === "string" ? String(data.get("topic")).trim() : "";
  const availability = typeof data.get("availability") === "string" ? String(data.get("availability")).trim() : "";
  const note = typeof data.get("note") === "string" ? String(data.get("note")).trim() : "";
  if (!name || name.length > 100 || !/^[\w.+%-]+@[\w.-]+\.[a-z]{2,}$/i.test(email) || email.length > 254 ||
      !topic || topic.length > 160 || !availability || availability.length > 180 || note.length > 1200) {
    redirect("/?session=invalid#contact");
  }

  try {
    await db().sessionRequest.create({ data: { name, email, topic, availability, note } });
  } catch {
    console.error("Session request could not be saved.");
    redirect("/?session=error#contact");
  }
  try {
    await sendSessionRequestEmails({ name, email, topic, availability, note });
  } catch {
    console.error("Session request email notifications could not be sent.");
  }
  revalidatePath("/admin");
  redirect("/?session=sent#contact");
}

export async function updateSessionRequestStatus(data: FormData) {
  await requireAdmin();
  const id = field(data, "id", 40, true);
  const status = data.get("status");
  if (status !== "NEW" && status !== "REVIEWED") redirect("/admin?status=invalid");
  await db().sessionRequest.update({ where: { id }, data: { status } });
  revalidatePath("/admin");
  redirect("/admin?status=session-updated#session-requests");
}

export async function saveProfile(data: FormData) {
  await requireAdmin();
  const name = field(data, "name", 100, true).replace(/\s+/g, " ");
  const bio = field(data, "bio", 1200);
  const email = field(data, "email", 254);
  const interestInput = field(data, "interests", 1000);
  const quote = field(data, "quote", 500);
  const quoteEnabled = data.get("quoteEnabled") === "on";
  const interests = [...new Map(interestInput.split(/\r?\n/)
    .map((interest) => interest.trim().replace(/\s+/g, " "))
    .filter(Boolean)
    .map((interest) => [interest.toLocaleLowerCase(), interest])).values()];
  if (interests.length > 16 || interests.some((interest) => interest.length > 60)) redirect("/admin?status=invalid");
  if (email && !/^[\w.+%-]+@[\w.-]+\.[a-z]{2,}$/i.test(email)) redirect("/admin?status=invalid");
  const buyMeACoffeeUrl = optionalLink(data, "buyMeACoffeeUrl");

  const socialLinks: Record<string, string | string[] | boolean> = {};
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
    name, bio, email, buyMeACoffeeUrl, ...avatar, ...resume,
    ...(socialPlatforms.some(({ key }) => data.has(key)) ? { socialLinks: { ...socialLinks, interests, quote, quoteEnabled } } : {}),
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
  const longDescription = field(data, "longDescription", 12000);
  const url = optionalLink(data, "url");

  const order = field(data, "position", 5, true);
  if (!/^\d{1,4}$/.test(order)) redirect("/admin?status=invalid");

  const entry = {
    kind: kind as EntryKind, title, subtitle, description, longDescription,
    category: kind === "TECH" ? techCategory(field(data, "category", 60)) : null,
    color: null,
    ...(kind === "PROJECT" ? projectDetails(data) : {}),
    url: url ?? "", position: Number(order),
  };
  if (id) {
    const result = await db().entry.updateMany({ where: { id }, data: entry });
    if (!result.count) redirect("/admin?status=missing");
    revalidatePath(`/${kind === "PROJECT" ? "projects" : "experience"}/${id}`);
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

function savedBlog(slug: string, id: string) {
  updateTag(portfolioContentTag);
  revalidatePath("/");
  revalidatePath("/blogs");
  revalidatePath("/blogs/" + slug);
  revalidatePath("/admin");
  revalidatePath("/admin/blogs/" + id);
  redirect("/admin/blogs/" + id + "?status=blog-saved");
}

function blogError(id: string, status: string): never {
  redirect(`${id ? "/admin/blogs/" + id : "/admin/blogs/new"}?status=${status}`);
}

export async function saveBlog(data: FormData) {
  await requireAdmin();
  const id = field(data, "id", 40);
  const title = field(data, "title", 160, true);
  const requestedSlug = field(data, "slug", 180) || slugify(title);
  const slug = slugify(requestedSlug);
  if (!slug) blogError(id, "blog-slug");
  const excerpt = field(data, "excerpt", 320);
  const content = field(data, "content", 100_000, true);
  const rawTags = field(data, "tags", 400).split(",").map((tag) => tag.trim().replace(/\s+/g, " ")).filter(Boolean);
  const tags = [...new Map(rawTags.map((tag) => [tag.toLowerCase(), tag])).values()];
  if (tags.length > 12 || tags.some((tag) => tag.length > 32)) blogError(id, "blog-tags");
  const status: BlogStatus = data.get("status") === "PUBLISHED" ? "PUBLISHED" : "DRAFT";
  const client = db();
  const existing = id ? await client.blogPost.findUnique({ where: { id }, select: { id: true, publishedAt: true } }) : null;
  if (id && !existing) redirect("/admin?status=missing");
  const conflict = await client.blogPost.findFirst({ where: { slug, ...(id ? { id: { not: id } } : {}) }, select: { id: true } });
  if (conflict) blogError(id, "blog-slug");
  const publishedAt = status === "PUBLISHED" ? existing?.publishedAt ?? new Date() : null;
  const blogData = { title, slug, excerpt, content, tags, status, publishedAt };
  const savedPost = id
    ? await client.blogPost.update({ where: { id }, data: blogData, select: { id: true } })
    : await client.blogPost.create({ data: blogData, select: { id: true } });
  savedBlog(slug, savedPost.id);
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

function sniffBlogImage(bytes: Uint8Array) {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (bytes.length >= 8 && bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 && bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a) return "image/png";
  if (bytes.length >= 12 && String.fromCharCode(...bytes.subarray(0, 4)) === "RIFF" && String.fromCharCode(...bytes.subarray(8, 12)) === "WEBP") return "image/webp";
  if (bytes.length >= 6 && ["GIF87a", "GIF89a"].includes(String.fromCharCode(...bytes.subarray(0, 6)))) return "image/gif";
  return null;
}

export async function uploadBlogImage(data: FormData): Promise<{ url?: string; error?: string }> {
  await requireAdmin();
  const file = data.get("image");
  if (!(file instanceof File) || file.size === 0) return { error: "Choose an image to upload." };
  if (file.size > 5 * 1024 * 1024) return { error: "Images must be 5 MB or smaller." };
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const mimeType = sniffBlogImage(bytes);
  if (!mimeType) return { error: "Use a valid JPEG, PNG, WebP, or GIF image." };
  const filename = file.name.replace(/[^\p{L}\p{N}._-]+/gu, "-").slice(0, 120) || "blog-image";
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;
  if (!cloudName || !apiKey || !apiSecret) {
    return { error: "Cloudinary is not configured. Check CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET." };
  }

  const upload = new FormData();
  upload.set("file", new Blob([buffer], { type: mimeType }), filename);
  upload.set("folder", "portfolio/blogs");
  upload.set("public_id", randomUUID());
  upload.set("overwrite", "false");

  try {
    const endpoint = `https://api.cloudinary.com/v1_1/${encodeURIComponent(cloudName)}/image/upload`;
    const response = await fetch(endpoint, {
      method: "POST",
      headers: { Authorization: `Basic ${Buffer.from(`${apiKey}:${apiSecret}`).toString("base64")}` },
      body: upload,
      signal: AbortSignal.timeout(45_000),
    });
    const result = await response.json() as { secure_url?: unknown; error?: { message?: unknown } };
    if (!response.ok || typeof result.secure_url !== "string") {
      console.error("Cloudinary blog image upload failed:", response.status, result.error?.message);
      return { error: response.status === 401 ? "Cloudinary rejected the configured API credentials." : "Cloudinary could not upload this image. Check the Cloudinary account and try again." };
    }
    return { url: result.secure_url };
  } catch (error) {
    console.error("Cloudinary blog image upload failed:", error instanceof Error ? error.message : "Unknown upload error");
    return { error: "Could not reach Cloudinary. Check the server connection and try again." };
  }
}
