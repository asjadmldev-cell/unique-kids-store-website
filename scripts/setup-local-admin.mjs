import { mkdir, writeFile, access, chmod } from "node:fs/promises";
import { resolve, join } from "node:path";
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
const root = resolve(".local");
const data = join(root, "postgres");
const socket = "/private/tmp/ukz-admin-pg";
await mkdir(root, { recursive: true, mode: 0o700 });
await mkdir(socket, { recursive: true, mode: 0o700 });
await chmod(socket, 0o700);
function run(cmd, args, env = process.env) {
  const r = spawnSync(cmd, args, { stdio: "inherit", env });
  if (r.status !== 0) throw Error(`${cmd} failed`);
}
try {
  await access(join(data, "PG_VERSION"));
} catch {
  run("initdb", [
    "-D",
    data,
    "-U",
    "ukz_local",
    "--auth-local=trust",
    "--auth-host=reject",
    "--encoding=UTF8",
    "--no-locale",
  ]);
}
const status = spawnSync("pg_ctl", ["-D", data, "status"], { stdio: "ignore" });
if (status.status !== 0)
  run("pg_ctl", [
    "-D",
    data,
    "-l",
    join(root, "postgres.log"),
    "-o",
    `-k ${socket} -c listen_addresses=''`,
    "-w",
    "start",
  ]);
const url = `postgresql://ukz_local@localhost/ukz_local?host=${encodeURIComponent(socket)}`;
const exists = spawnSync(
  "psql",
  [
    "-h",
    socket,
    "-U",
    "ukz_local",
    "-d",
    "postgres",
    "-tAc",
    "SELECT 1 FROM pg_database WHERE datname='ukz_local'",
  ],
  { encoding: "utf8" },
);
if (exists.stdout.trim() !== "1")
  run("createdb", ["-h", socket, "-U", "ukz_local", "ukz_local"]);
try {
  await access(".env");
} catch {
  await writeFile(
    ".env",
    `DATABASE_URL="${url}"\nAPP_URL="http://127.0.0.1:3001"\nBETTER_AUTH_URL="http://127.0.0.1:3001"\nBETTER_AUTH_SECRET="${randomBytes(48).toString("base64url")}"\n`,
    { mode: 0o600 },
  );
}
run("npm", ["run", "db:deploy"]);
run("npm", ["run", "db:seed"]);
run("node", ["--import", "tsx", "scripts/provision-admin.ts"]);
