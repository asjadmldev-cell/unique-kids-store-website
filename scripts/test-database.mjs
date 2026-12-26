import { mkdtemp, mkdir, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawnSync } from "node:child_process";

// Always creates its own cluster. It never resets or connects to DATABASE_URL.
const root = await mkdtemp(join(tmpdir(), "ukz-pg-test-"));
const data = join(root, "data");
const socket = join(root, "socket");
await mkdir(socket, { mode: 0o700 });
let started = false;

function run(command, args, env = process.env) {
  const result = spawnSync(command, args, { stdio: "inherit", env });
  if (result.error) throw new Error(`Cannot run ${command}: ${result.error.code}`);
  if (result.status !== 0) throw new Error(`${command} exited with status ${result.status}`);
}

try {
  run("initdb", ["-D", data, "-U", "ukz_test", "--auth-local=trust", "--auth-host=reject", "--encoding=UTF8", "--no-locale"]);
  // Unix socket only, in a private temporary directory; no network listener.
  run("pg_ctl", ["-D", data, "-l", join(root, "postgres.log"), "-o", `-k ${socket} -c listen_addresses=''`, "-w", "start"]);
  started = true;
  run("createdb", ["-h", socket, "-U", "ukz_test", "ukz_test"]);
  const url = `postgresql://ukz_test@localhost/ukz_test?host=${encodeURIComponent(socket)}`;
  const env = { ...process.env, NODE_ENV: "test", DATABASE_URL: url, TEST_DATABASE_URL: url, UKZ_ISOLATED_DATABASE: "1" };
  run("npm", ["run", "db:deploy"], env);
  run("npm", ["run", "db:deploy"], env); // Re-running deploy must be harmless.
  run("npm", ["run", "db:seed"], env);
  run("npm", ["run", "db:seed"], env); // Bootstrap must not duplicate rows.
  run("npm", ["run", "test:integration"], env);
} catch (error) {
  console.error(error.message);
  process.exitCode = 1;
} finally {
  if (started) {
    const result = spawnSync("pg_ctl", ["-D", data, "-m", "fast", "-w", "stop"], { stdio: "inherit" });
    if (result.status !== 0) {
      console.error(`Could not stop the isolated test database. Data retained at ${root}`);
      process.exitCode = 1;
    } else await rm(root, { recursive: true, force: true });
  } else await rm(root, { recursive: true, force: true });
}
