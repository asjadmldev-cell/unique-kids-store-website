import "dotenv/config";
import { createDatabaseClient } from "../src/server/database-client";
import { parseServerEnvironment, requireDatabaseUrl } from "../src/server/env-schema";

const db = createDatabaseClient(requireDatabaseUrl(parseServerEnvironment(process.env)));

const roles: Record<string, string[]> = {
  "Super Admin": ["products.read", "products.write", "inventory.read", "inventory.write", "orders.read", "orders.fulfill", "refunds.create", "customers.read", "payments.read", "content.write", "reports.read", "settings.write", "users.manage"],
  Admin: ["products.read", "products.write", "inventory.read", "inventory.write", "orders.read", "orders.fulfill", "refunds.create", "customers.read", "payments.read", "content.write", "reports.read"],
  "Product Manager": ["products.read", "products.write", "inventory.read", "inventory.write", "content.write"],
  "Order Manager": ["orders.read", "orders.fulfill", "inventory.read", "customers.read"],
  "Support Staff": ["orders.read", "customers.read"],
};

const categories = [
  ["Baby Products", "baby-products"], ["Kids Toys", "kids-toys"], ["Vehicles", "vehicles"],
  ["Ride-On Toys", "ride-on-toys"], ["Outdoor Toys", "outdoor-toys"], ["Learning & Educational Toys", "learning-educational-toys"],
  ["Dolls", "dolls"], ["Construction Toys", "construction-toys"], ["Games", "games"],
  ["Baby Walkers", "baby-walkers"], ["Baby Cradles & Bassinets", "baby-cradles-bassinets"],
  ["Kids Fashion", "kids-fashion"], ["Accessories", "accessories"],
];

try {
  await db.$transaction(async (tx) => {
    for (const [name, keys] of Object.entries(roles)) {
      // Preserve any existing administrator-edited permission assignments.
      if (await tx.role.findUnique({ where: { name } })) continue;
      const role = await tx.role.create({ data: { name } });
      for (const key of keys) {
        const permission = await tx.permission.upsert({ where: { key }, create: { key }, update: {} });
        await tx.rolePermission.upsert({ where: { roleId_permissionId: { roleId: role.id, permissionId: permission.id } }, create: { roleId: role.id, permissionId: permission.id }, update: {} });
      }
    }
    for (const [sortOrder, [name, slug]] of categories.entries()) {
      await tx.category.upsert({ where: { slug }, create: { name, slug, sortOrder, enabled: false }, update: {} });
    }
  });
  console.log("Seeded roles, permissions and disabled category taxonomy. No users, products, orders or stock were created.");
} finally {
  await db.$disconnect();
}
