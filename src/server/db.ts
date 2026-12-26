import "server-only";
import { createDatabaseClient } from "./database-client";
import { getServerEnvironment } from "./env";
import { requireDatabaseUrl } from "./env-schema";

const databaseGlobal = globalThis as unknown as { ukzDatabase?: ReturnType<typeof createDatabaseClient> };

export function getDatabase() {
  if (!databaseGlobal.ukzDatabase) databaseGlobal.ukzDatabase = createDatabaseClient(requireDatabaseUrl(getServerEnvironment()));
  return databaseGlobal.ukzDatabase;
}
