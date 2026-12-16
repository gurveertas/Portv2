import { createHash } from "node:crypto";
import { unstable_cache } from "next/cache";
import type { Entry, Profile } from "../generated/prisma/client";
import { db } from "./db";

export const sections = {
  EXPERIENCE: "Experience",
  PROJECT: "Projects",
  TECH: "Tech stack",
  FAQ: "Questions",
} as const;

export type PortfolioProfile = Pick<Profile, "id" | "name" | "bio" | "email" | "avatarVersion" | "socialLinks" | "resumeVersion" | "buyMeACoffeeUrl"> & { interests: string[]; quote: string; quoteEnabled: boolean };

const defaultInterests = ["Backend engineering", "AI", "Music", "Fitness", "Reading"];
const defaultQuote = "Stay curious. Keep building.";

function profileSettingsFromJson(value: unknown) {
  const settings = value && typeof value === "object" && !Array.isArray(value)
    ? value as Record<string, unknown>
    : {};
  return {
    interests: Array.isArray(settings.interests)
      ? settings.interests.filter((interest): interest is string => typeof interest === "string").slice(0, 16)
      : defaultInterests,
    quote: typeof settings.quote === "string" ? settings.quote : defaultQuote,
    quoteEnabled: typeof settings.quoteEnabled === "boolean" ? settings.quoteEnabled : true,
  };
}

const sampleProfile: PortfolioProfile = {
  id: 1,
  name: "Your Name",
  bio: "I build for the web. This is a collection of what I’ve worked on, what I’m learning, and the tools I reach for along the way.",
  email: "",
  interests: defaultInterests,
  quote: defaultQuote,
  quoteEnabled: true,
  avatarVersion: null,
  socialLinks: null,
  resumeVersion: null,
  buyMeACoffeeUrl: "https://buymeacoffee.com/gurveer88",
};

type SampleEntry = Omit<Entry, "demoVideoUrl" | "featured" | "technologies" | "codeUrl" | "color" | "longDescription">;

const sampleEntries: SampleEntry[] = [
  { id: "exp-1", kind: "EXPERIENCE", title: "Independent development", subtitle: "2025 — Present", description: "Building web projects from concept to release, with a focus on clear interfaces and maintainable code.", url: "", position: 0, category: null },
  { id: "exp-2", kind: "EXPERIENCE", title: "Collaborative projects", subtitle: "2024 — 2025", description: "Working with teammates to turn rough ideas into prototypes and iterate on feedback.", url: "", position: 1, category: null },
  { id: "exp-3", kind: "EXPERIENCE", title: "Learning in public", subtitle: "2024", description: "Building small experiments to understand how the browser, server, and database fit together.", url: "", position: 2, category: null },
  { id: "exp-4", kind: "EXPERIENCE", title: "First web projects", subtitle: "2023", description: "Turning sketches into responsive pages and learning how people use them on different devices.", url: "", position: 3, category: null },
  { id: "project-1", kind: "PROJECT", title: "Portfolio", subtitle: "Full-stack web app", description: "An animated home for my work, with a content editor backed by PostgreSQL.", url: "", position: 0, category: null },
  ...[["Next.js", "Frontend"], ["TypeScript", "Frontend"], ["PostgreSQL", "Databases"], ["Prisma", "Backend"]]
    .map(([title, category], position): SampleEntry => ({
      id: "tech-" + position, kind: "TECH", title, subtitle: "", description: "", url: "", position, category,
    })),
];

export const sampleContent = {
  profile: sampleProfile,
  entries: sampleEntries.map((entry): Entry => ({
    ...entry, demoVideoUrl: null, featured: false, technologies: [], codeUrl: null, color: null, longDescription: "",
  })),
};
export const portfolioContentTag = "portfolio-content";

async function readContent() {
  const client = db();
  const [storedProfile, entries] = await Promise.all([
    client.profile.findUnique({
      where: { id: 1 },
      select: { id: true, name: true, bio: true, email: true, avatarVersion: true, socialLinks: true, resumeVersion: true, buyMeACoffeeUrl: true },
    }),
    client.entry.findMany({ orderBy: [{ position: "asc" }, { id: "asc" }] }),
  ]);
  const profile = storedProfile
    ? { ...storedProfile, ...profileSettingsFromJson(storedProfile.socialLinks) }
    : { id: 1, name: "Your Name", bio: "", email: "", interests: defaultInterests, quote: defaultQuote, quoteEnabled: true, avatarVersion: null, socialLinks: null, resumeVersion: null, buyMeACoffeeUrl: "https://buymeacoffee.com/gurveer88" };
  return { profile, entries };
}

export async function getContent({ cached = false } = {}) {
  const url = process.env.DATABASE_URL;
  if (!url) return sampleContent;
  try {
    if (!cached) return await readContent();
    const databaseKey = createHash("sha256").update(url).digest("hex");
    return await unstable_cache(readContent, [portfolioContentTag, "profile-settings-v2", databaseKey], {
      tags: [portfolioContentTag],
      revalidate: 600,
    })();
  } catch (error) {
    if (error instanceof Error && "code" in error && ["P1000", "P1001"].includes(String(error.code))) return null;
    throw error;
  }
}
