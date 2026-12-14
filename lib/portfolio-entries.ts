import type { Entry, EntryKind } from "../generated/prisma/client";
import { db } from "./db";

export type DetailEntryKind = Extract<EntryKind, "PROJECT" | "EXPERIENCE">;

export function getPortfolioEntry(id: string, kind: DetailEntryKind): Promise<Entry | null> {
  if (!process.env.DATABASE_URL) return Promise.resolve(null);
  return db().entry.findFirst({ where: { id, kind } });
}
