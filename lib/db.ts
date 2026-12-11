import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client";

// Bump this when prisma/schema.prisma changes so Next.js HMR drops stale clients.
const prismaSchemaVersion = "20261211020000";
const globalDb = globalThis as typeof globalThis & {
  portfolioDb?: PrismaClient;
  portfolioDbSchemaVersion?: string;
};

export function db() {
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) throw new Error("DATABASE_URL is required");

  if (globalDb.portfolioDb && globalDb.portfolioDbSchemaVersion !== prismaSchemaVersion) {
    const staleClient = globalDb.portfolioDb;
    globalDb.portfolioDb = undefined;
    void staleClient.$disconnect().catch(() => undefined);
  }
  globalDb.portfolioDbSchemaVersion = prismaSchemaVersion;

  return globalDb.portfolioDb ??= new PrismaClient({
    adapter: new PrismaPg({ connectionString }),
  });
}
