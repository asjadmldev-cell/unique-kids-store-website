import "dotenv/config";

try {
  const url = new URL(process.env.DATABASE_URL || "");
  if (!["postgres:", "postgresql:"].includes(url.protocol) || !url.hostname || url.pathname.length < 2) throw new Error();
} catch {
  console.error("Set a valid PostgreSQL DATABASE_URL before running database commands. See .env.example.");
  process.exit(1);
}
