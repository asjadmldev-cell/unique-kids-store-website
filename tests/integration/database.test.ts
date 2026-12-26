import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { randomUUID } from "node:crypto";
import { createDatabaseClient } from "@/server/database-client";

const url = process.env.TEST_DATABASE_URL;
if (!url || process.env.UKZ_ISOLATED_DATABASE !== "1") throw new Error("Run npm run test:db to use an isolated database. This suite never uses the application database.");
const db = createDatabaseClient(url);
const unique = () => randomUUID();

async function productFixture() {
  return db.product.create({ data: {
    title: "TEST ONLY — database fixture", slug: `test-${unique()}`,
    variants: { create: { sku: `TEST-${unique()}`, mrp: "100.00", sellingPrice: "80.00", inventory: { create: {} } } },
  }, include: { variants: { include: { inventory: true } } } });
}

async function stockFixture(quantity = 2) {
  const product = await productFixture();
  const inventory = product.variants[0].inventory!;
  await db.inventoryMovement.create({ data: { inventoryId: inventory.id, onHandDelta: quantity, reservedDelta: 0, reason: "OPENING_STOCK", operationKey: unique() } });
  return { product, inventory };
}

async function orderFixture() {
  const customer = await db.customer.create({ data: { name: "TEST ONLY" } });
  const cart = await db.cart.create({ data: { customerId: customer.id } });
  const checkout = await db.checkoutSession.create({ data: { cartId: cart.id, customerId: customer.id, idempotencyKey: unique(), expiresAt: new Date(Date.now() + 60_000) } });
  const product = await productFixture();
  return db.order.create({ data: {
    number: `TEST-${unique()}`, idempotencyKey: unique(), customerId: customer.id, checkoutId: checkout.id,
    contactSnapshot: { name: "TEST ONLY" }, shippingAddressSnapshot: { city: "Test" },
    subtotal: "80.00", discount: "0.00", tax: "0.00", shipping: "0.00", total: "80.00",
    items: { create: { variantId: product.variants[0].id, sku: product.variants[0].sku, title: product.title, variantSnapshot: {}, quantity: 1, unitPrice: "80.00", subtotal: "80.00", taxRate: "0.00", total: "80.00" } },
  }, include: { items: true } });
}

beforeAll(async () => { await db.$connect(); });
afterAll(async () => { await db.$disconnect(); });

describe("migrations and safe bootstrap", () => {
  it("applies both migrations exactly once", async () => {
    const migrations = await db.$queryRaw<{ count: bigint }[]>`SELECT count(*) FROM "_prisma_migrations" WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL`;
    expect(Number(migrations[0].count)).toBe(2);
  });
  it("seeds taxonomy and permissions without users, products or sales", async () => {
    expect(await db.role.count()).toBe(5);
    expect(await db.permission.count()).toBe(13);
    expect(await db.category.count()).toBe(13);
    expect(await db.category.count({ where: { enabled: true } })).toBe(0);
    expect(await db.user.count()).toBe(0);
    expect(await db.product.count()).toBe(0);
    expect(await db.order.count()).toBe(0);
  });
});

describe("catalogue constraints", () => {
  it("rejects duplicate SKUs", async () => {
    const p = await productFixture();
    await expect(db.productVariant.create({ data: { productId: p.id, sku: p.variants[0].sku, optionKey: unique() } })).rejects.toThrow();
  });
  it("keeps unknown prices as draft nulls and rejects activation", async () => {
    const p = await productFixture();
    const variant = await db.productVariant.create({ data: { productId: p.id, sku: unique(), optionKey: unique() } });
    expect(variant.sellingPrice).toBeNull();
    await expect(db.productVariant.update({ where: { id: variant.id }, data: { active: true } })).rejects.toThrow();
  });
  it("rejects negative prices and selling prices above MRP", async () => {
    const p = await productFixture();
    await expect(db.productVariant.update({ where: { id: p.variants[0].id }, data: { sellingPrice: "-0.01" } })).rejects.toThrow();
    await expect(db.productVariant.update({ where: { id: p.variants[0].id }, data: { sellingPrice: "100.01" } })).rejects.toThrow();
  });
  it("prevents category cycles", async () => {
    const parent = await db.category.create({ data: { name: "TEST", slug: unique() } });
    const child = await db.category.create({ data: { name: "TEST", slug: unique(), parentId: parent.id } });
    await expect(db.category.update({ where: { id: parent.id }, data: { parentId: child.id } })).rejects.toThrow();
  });
  it("prevents attaching a variant image to a different product", async () => {
    const first = await productFixture();
    const second = await productFixture();
    await expect(db.productImage.create({ data: { productId: first.id, variantId: second.variants[0].id, url: "https://example.com/test.png", alt: "TEST ONLY" } })).rejects.toThrow();
  });
});

describe("inventory ledger", () => {
  it("applies a movement and rejects a repeated operation key", async () => {
    const { inventory } = await stockFixture();
    const operationKey = unique();
    const data = { inventoryId: inventory.id, onHandDelta: 3, reservedDelta: 0, reason: "RECEIPT" as const, operationKey };
    await db.inventoryMovement.create({ data });
    await expect(db.inventoryMovement.create({ data })).rejects.toThrow();
    const balance = await db.inventory.findUniqueOrThrow({ where: { id: inventory.id } });
    expect(balance.onHand).toBe(5);
    expect(balance.version).toBe(2);
  });
  it("rejects silent balance overwrites at commit", async () => {
    const { inventory } = await stockFixture();
    await expect(db.$transaction(async (tx) => {
      await tx.inventory.update({ where: { id: inventory.id }, data: { onHand: 25 } });
    })).rejects.toThrow();
    expect((await db.inventory.findUniqueOrThrow({ where: { id: inventory.id } })).onHand).toBe(2);
  });
  it("rejects nonzero opening stock without a movement", async () => {
    const p = await productFixture();
    const variant = await db.productVariant.create({ data: { productId: p.id, sku: unique(), optionKey: unique() } });
    await expect(db.inventory.create({ data: { variantId: variant.id, onHand: 10 } })).rejects.toThrow();
  });
  it("preserves movement history", async () => {
    const { inventory } = await stockFixture();
    const movement = await db.inventoryMovement.findFirstOrThrow({ where: { inventoryId: inventory.id } });
    await expect(db.inventoryMovement.update({ where: { id: movement.id }, data: { onHandDelta: 9 } })).rejects.toThrow();
    await expect(db.inventoryMovement.delete({ where: { id: movement.id } })).rejects.toThrow();
  });
  it("allows only one concurrent reservation of the last unit", async () => {
    const { inventory } = await stockFixture(1);
    const outcomes = await Promise.allSettled([1, 2].map(() => db.inventoryMovement.create({ data: { inventoryId: inventory.id, onHandDelta: 0, reservedDelta: 1, reason: "RESERVATION", operationKey: unique() } })));
    expect(outcomes.filter((result) => result.status === "fulfilled")).toHaveLength(1);
    expect(outcomes.filter((result) => result.status === "rejected")).toHaveLength(1);
    const balance = await db.inventory.findUniqueOrThrow({ where: { id: inventory.id } });
    expect(balance.onHand).toBe(1);
    expect(balance.reserved).toBe(1);
  });
  it("rolls back an overselling movement and its balance update together", async () => {
    const { inventory } = await stockFixture(1);
    const operationKey = unique();
    await expect(db.inventoryMovement.create({ data: { inventoryId: inventory.id, onHandDelta: -2, reservedDelta: 0, reason: "SALE", operationKey } })).rejects.toThrow();
    expect(await db.inventoryMovement.findUnique({ where: { operationKey } })).toBeNull();
    expect((await db.inventory.findUniqueOrThrow({ where: { id: inventory.id } })).onHand).toBe(1);
  });
});

describe("orders and financial records", () => {
  it("preserves item snapshots after catalogue edits and denies snapshot mutations", async () => {
    const order = await orderFixture();
    const item = order.items[0];
    await db.productVariant.update({ where: { id: item.variantId! }, data: { sellingPrice: "90.00" } });
    expect((await db.orderItem.findUniqueOrThrow({ where: { id: item.id } })).unitPrice.toFixed(2)).toBe("80.00");
    await expect(db.orderItem.update({ where: { id: item.id }, data: { title: "changed" } })).rejects.toThrow();
    await expect(db.order.update({ where: { id: order.id }, data: { shippingAddressSnapshot: { city: "changed" } } })).rejects.toThrow();
    await db.order.update({ where: { id: order.id }, data: { status: "CONFIRMED" } });
    expect((await db.order.findUniqueOrThrow({ where: { id: order.id } })).status).toBe("CONFIRMED");
  });
  it("deduplicates provider events", async () => {
    const data = { provider: "razorpay", providerEventId: unique(), payloadChecksum: "test-fixture" };
    await db.webhookEvent.create({ data });
    await expect(db.webhookEvent.create({ data })).rejects.toThrow();
  });
  it("enforces payment capture bounds", async () => {
    const order = await orderFixture();
    await expect(db.payment.create({ data: { orderId: order.id, method: "RAZORPAY", provider: "razorpay", operationKey: unique(), amount: "80.00", capturedAmount: "80.01" } })).rejects.toThrow();
  });
  it("rejects invalid order item arithmetic", async () => {
    const order = await orderFixture();
    await expect(db.orderItem.create({ data: { orderId: order.id, sku: "TEST", title: "TEST", variantSnapshot: {}, quantity: 2, unitPrice: "10.00", subtotal: "10.00", taxRate: "0.00", total: "10.00" } })).rejects.toThrow();
  });
  it("rejects expired intervals and discounts over 100 percent", async () => {
    const now = new Date();
    await expect(db.coupon.create({ data: { code: `TEST-${unique().toUpperCase()}`, type: "PERCENTAGE", value: "101", startsAt: now, expiresAt: new Date(now.getTime() + 60_000) } })).rejects.toThrow();
    await expect(db.coupon.create({ data: { code: `TEST-${unique().toUpperCase()}`, type: "FIXED", value: "10", startsAt: now, expiresAt: now } })).rejects.toThrow();
  });
});
