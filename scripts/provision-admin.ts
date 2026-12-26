import "dotenv/config";
import { randomBytes, randomUUID } from "node:crypto";
import { writeFile } from "node:fs/promises";
import { hashPassword } from "better-auth/crypto";
import { createDatabaseClient } from "../src/server/database-client";
if (!process.env.DATABASE_URL) throw Error("Database required");
const db = createDatabaseClient(process.env.DATABASE_URL);
try {
  const email = "admin@uniquekidszone.local";
  if (!(await db.user.findUnique({ where: { email } }))) {
    const password = randomBytes(18).toString("base64url");
    const hash = await hashPassword(password);
    await db.$transaction(async (tx) => {
      const userId = randomUUID();
      const role = await tx.role.findUniqueOrThrow({
        where: { name: "Super Admin" },
      });
      await tx.user.create({
        data: {
          id: userId,
          name: "Store Administrator",
          email,
          emailVerified: true,
          accounts: {
            create: {
              providerId: "credential",
              accountId: userId,
              password: hash,
            },
          },
          roles: { create: { roleId: role.id } },
        },
      });
    });
    await writeFile(
      ".local/admin-access.txt",
      `Local admin portal: http://127.0.0.1:3001/admin\nEmail: ${email}\nPassword: ${password}\n\nChange your password from Admin > Settings after signing in.\n`,
      { mode: 0o600 },
    );
    console.log(
      "Local admin created. Credentials saved to .local/admin-access.txt.",
    );
  } else console.log("Existing administrator preserved.");
} finally {
  await db.$disconnect();
}
