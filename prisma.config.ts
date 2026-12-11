import "dotenv/config";
import { defineConfig } from "prisma/config";

const runtimeUrl = process.env.DATABASE_URL ?? "";
const sessionPoolerUrl = runtimeUrl.replace(/(\.pooler\.supabase\.com):6543(?=\/)/, "$1:5432");

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations" },
  // Prisma Migrate needs a direct/session connection; DATABASE_URL can stay pooled for runtime.
  datasource: { url: process.env.DIRECT_URL ?? sessionPoolerUrl },
});
