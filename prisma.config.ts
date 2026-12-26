import "dotenv/config";
import { defineConfig } from "prisma/config";

export default defineConfig({
  schema: "prisma/schema.prisma",
  migrations: { path: "prisma/migrations", seed: "tsx prisma/seed.ts" },
  // A URL is needed only for database operations, not validate/generate/build.
  datasource: { url: process.env.DATABASE_URL || undefined },
});
