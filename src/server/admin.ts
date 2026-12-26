import "server-only";
import { hashPassword } from "better-auth/crypto";
import { randomUUID } from "node:crypto";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { getDatabase } from "./db";
import type { getAdmin } from "./auth";
type Admin = NonNullable<Awaited<ReturnType<typeof getAdmin>>>;
export const sectionPermissions: Record<string, string> = {
  dashboard: "reports.read",
  products: "products.read",
  categories: "products.read",
  inventory: "inventory.read",
  orders: "orders.read",
  customers: "customers.read",
  payments: "payments.read",
  coupons: "content.write",
  banners: "content.write",
  reports: "reports.read",
  team: "users.manage",
  activity: "users.manage",
  settings: "settings.write",
};
export class AdminError extends Error {
  constructor(
    message: string,
    public status = 400,
  ) {
    super(message);
  }
}
export function permit(user: Admin, key: string) {
  if (!user.permissions.includes(key))
    throw new AdminError("You do not have permission for this action.", 403);
}
export async function readAdmin(
  section: string,
  user: Admin,
  q = "",
  page = 1,
) {
  const permission = sectionPermissions[section];
  if (!permission) throw new AdminError("Page not found.", 404);
  permit(user, permission);
  const db = getDatabase();
  const take = 25,
    skip = (page - 1) * take;
  const search = { contains: q, mode: "insensitive" as const };
  if (section === "dashboard" || section === "reports") {
    const [
      products,
      orders,
      customers,
      revenue,
      inventory,
      recent,
      activity,
      statuses,
    ] = await Promise.all([
      db.product.count({ where: { deletedAt: null } }),
      db.order.count(),
      db.customer.count(),
      db.payment.aggregate({
        _sum: { capturedAmount: true },
        where: {
          status: { in: ["CAPTURED", "PARTIALLY_REFUNDED", "REFUNDED"] },
        },
      }),
      db.inventory.findMany({
        where: {
          variant: {
            deletedAt: null,
            product: { deletedAt: null, isDemo: false },
          },
        },
        include: { variant: { include: { product: true } } },
      }),
      db.order.findMany({
        take: 6,
        orderBy: { createdAt: "desc" },
        include: { customer: true },
      }),
      db.auditLog.findMany({
        take: 6,
        orderBy: { createdAt: "desc" },
        include: { actor: { select: { name: true } } },
      }),
      db.order.groupBy({ by: ["status"], _count: true }),
    ]);
    return {
      products,
      orders,
      customers,
      revenue: revenue._sum.capturedAmount?.toString() ?? "0",
      lowStock: inventory
        .filter((i) => i.onHand - i.reserved <= i.lowStockThreshold)
        .slice(0, 8),
      recent,
      activity,
      statuses,
    };
  }
  if (section === "products") {
    const where = {
      deletedAt: null,
      OR: [{ title: search }, { variants: { some: { sku: search } } }],
    };
    return {
      rows: await db.product.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: "desc" },
        include: {
          variants: {
            where: { deletedAt: null },
            include: { inventory: true },
          },
          images: true,
          categories: true,
          brand: true,
        },
      }),
      total: await db.product.count({ where }),
      categories: await db.category.findMany({
        where: { deletedAt: null },
        orderBy: { name: "asc" },
      }),
    };
  }
  if (section === "categories") {
    const where = { deletedAt: null, name: search };
    return {
      rows: await db.category.findMany({
        where,
        skip,
        take,
        orderBy: { sortOrder: "asc" },
        include: { _count: { select: { products: true } } },
      }),
      total: await db.category.count({ where }),
    };
  }
  if (section === "inventory") {
    const where = {
      variant: {
        deletedAt: null,
        OR: [{ sku: search }, { product: { title: search } }],
      },
    };
    return {
      rows: await db.inventory.findMany({
        where,
        skip,
        take,
        include: {
          variant: { include: { product: true } },
          movements: { take: 5, orderBy: { createdAt: "desc" } },
        },
        orderBy: { updatedAt: "desc" },
      }),
      total: await db.inventory.count({ where }),
    };
  }
  if (section === "orders") {
    const where = { number: search };
    return {
      rows: await db.order.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: "desc" },
        include: {
          customer: true,
          items: true,
          events: { orderBy: { createdAt: "desc" } },
          shipments: true,
        },
      }),
      total: await db.order.count({ where }),
    };
  }
  if (section === "customers") {
    const where = { OR: [{ name: search }, { email: search }] };
    return {
      rows: await db.customer.findMany({
        where,
        skip,
        take,
        orderBy: { createdAt: "desc" },
        include: { _count: { select: { orders: true } } },
      }),
      total: await db.customer.count({ where }),
    };
  }
  if (section === "payments")
    return {
      rows: await db.payment.findMany({
        where: { order: { number: search } },
        skip,
        take,
        orderBy: { createdAt: "desc" },
        include: { order: { select: { number: true } } },
      }),
      total: await db.payment.count({ where: { order: { number: search } } }),
    };
  if (section === "coupons")
    return {
      rows: await db.coupon.findMany({
        where: { code: search },
        skip,
        take,
        orderBy: { createdAt: "desc" },
      }),
      total: await db.coupon.count({ where: { code: search } }),
    };
  if (section === "banners")
    return {
      rows: await db.banner.findMany({
        where: { title: search },
        skip,
        take,
        orderBy: { sortOrder: "asc" },
      }),
      total: await db.banner.count({ where: { title: search } }),
    };
  if (section === "team")
    return {
      rows: await db.user.findMany({
        where: {
          roles: { some: {} },
          OR: [{ name: search }, { email: search }],
        },
        skip,
        take,
        select: {
          id: true,
          name: true,
          email: true,
          status: true,
          createdAt: true,
          roles: { include: { role: true } },
        },
      }),
      total: await db.user.count({
        where: {
          roles: { some: {} },
          OR: [{ name: search }, { email: search }],
        },
      }),
      roles: await db.role.findMany({
        select: { id: true, name: true },
        orderBy: { name: "asc" },
      }),
    };
  if (section === "activity")
    return {
      rows: await db.auditLog.findMany({
        where: {
          OR: [
            { action: search },
            { targetType: search },
            { actor: { name: search } },
          ],
        },
        skip,
        take,
        orderBy: { createdAt: "desc" },
        include: { actor: { select: { name: true } } },
      }),
      total: await db.auditLog.count({
        where: {
          OR: [
            { action: search },
            { targetType: search },
            { actor: { name: search } },
          ],
        },
      }),
    };
  return {
    settings: await db.storeSetting.findUnique({
      where: { key: "store-profile" },
    }),
    user: { name: user.name, email: user.email },
  };
}
const id = z.string().uuid();
const text = z.string().trim().min(1).max(200);
const slug = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  .max(150);
const money = z
  .string()
  .regex(/^\d{1,10}(\.\d{1,2})?$/, "Enter a valid price (up to two decimals).");
const image = z
  .string()
  .max(2000)
  .refine(
    (v) =>
      v === "" ||
      /^\/uploads\/[a-zA-Z0-9.-]+$/.test(v) ||
      /^\/images\/[a-zA-Z0-9.-]+$/.test(v) ||
      /^https:\/\//.test(v),
    "Use an uploaded image or HTTPS image URL.",
  );
const schemas = {
  staff: z
    .object({
      id: z.string().optional(),
      name: text,
      email: z.email().transform((v) => v.toLowerCase()),
      roleId: id,
      status: z.enum(["ACTIVE", "SUSPENDED"]),
      password: z
        .string()
        .max(128)
        .refine(
          (v) => v.length === 0 || v.length >= 12,
          "Passwords need at least 12 characters.",
        ),
    })
    .refine(
      (v) => !!v.id || v.password.length >= 12,
      "Set an initial password for the new staff member.",
    ),
  product: z
    .object({
      id: id.optional(),
      title: text,
      slug,
      sku: text,
      description: z.string().trim().max(10000),
      status: z.enum(["DRAFT", "PUBLISHED", "ARCHIVED"]),
      price: money,
      mrp: money,
      categoryId: id,
      imageUrl: image,
    })
    .refine(
      (v) => new Prisma.Decimal(v.price).lte(v.mrp),
      "Selling price cannot exceed MRP.",
    ),
  category: z.object({
    id: id.optional(),
    name: text,
    slug,
    description: z.string().max(2000),
    enabled: z.boolean(),
    sortOrder: z.number().int().min(0).max(999),
  }),
  stock: z.object({
    id,
    delta: z
      .number()
      .int()
      .min(-100000)
      .max(100000)
      .refine((v) => v !== 0, "Enter a non-zero adjustment."),
    note: z.string().trim().min(5).max(500),
    operationKey: z.string().uuid(),
  }),
  coupon: z
    .object({
      id: id.optional(),
      code: z
        .string()
        .trim()
        .regex(/^[A-Z0-9_-]{3,30}$/),
      type: z.enum(["PERCENTAGE", "FIXED"]),
      value: money,
      minimumOrder: money,
      startsAt: z.iso.datetime(),
      expiresAt: z.iso.datetime(),
      active: z.boolean(),
    })
    .refine(
      (v) => new Date(v.expiresAt) > new Date(v.startsAt),
      "End date must be after the start date.",
    )
    .refine(
      (v) =>
        Number(v.value) > 0 &&
        (v.type !== "PERCENTAGE" || Number(v.value) <= 100),
      "Enter a valid discount.",
    ),
  banner: z.object({
    id: id.optional(),
    title: text,
    subtitle: z.string().max(200),
    desktopUrl: image.refine(Boolean, "An image is required."),
    alt: text,
    ctaText: text,
    ctaDestination: z.string().regex(/^\/(?!\/)[a-zA-Z0-9/?=&_-]*$/),
    enabled: z.boolean(),
    sortOrder: z.number().int().min(0).max(999),
  }),
  settings: z.object({
    name: text,
    supportEmail: z.email(),
    phone: z.string().regex(/^[6-9]\d{9}$/),
    address: z.string().trim().min(10).max(500),
  }),
  fulfill: z.object({
    id,
    status: z.enum(["PROCESSING", "PACKED", "SHIPPED", "DELIVERED"]),
    note: z.string().trim().min(3).max(500),
    courier: z.string().trim().max(100),
    trackingNumber: z.string().trim().max(100),
    operationKey: z.string().uuid(),
  }),
};
export async function mutateAdmin(body: unknown, user: Admin) {
  const envelope = z
    .object({
      action: z.enum([
        "product",
        "category",
        "stock",
        "coupon",
        "banner",
        "settings",
        "fulfill",
        "staff",
      ]),
      data: z.unknown(),
    })
    .parse(body);
  const permissions = {
    staff: "users.manage",
    product: "products.write",
    category: "products.write",
    stock: "inventory.write",
    coupon: "content.write",
    banner: "content.write",
    settings: "settings.write",
    fulfill: "orders.fulfill",
  };
  permit(user, permissions[envelope.action]);
  return getDatabase().$transaction(async (tx) => {
    let targetId = "",
      changes: Prisma.InputJsonValue = {};
    if (envelope.action === "staff") {
      const v = schemas.staff.parse(envelope.data);
      if (v.id === user.id)
        throw new AdminError(
          "You cannot change your own role or suspend your own account.",
        );
      await tx.role.findUniqueOrThrow({ where: { id: v.roleId } });
      const userId = v.id ?? randomUUID();
      const data = { name: v.name, email: v.email, status: v.status };
      if (v.id) {
        await tx.user.update({ where: { id: userId }, data });
        await tx.userRole.deleteMany({ where: { userId } });
        await tx.session.deleteMany({ where: { userId } });
      } else
        await tx.user.create({
          data: { ...data, id: userId, emailVerified: true },
        });
      await tx.userRole.create({ data: { userId, roleId: v.roleId } });
      if (v.password) {
        const password = await hashPassword(v.password);
        await tx.authAccount.upsert({
          where: {
            providerId_accountId: {
              providerId: "credential",
              accountId: userId,
            },
          },
          create: {
            userId,
            providerId: "credential",
            accountId: userId,
            password,
          },
          update: { password },
        });
      }
      targetId = userId;
      changes = { name: v.name, roleId: v.roleId, status: v.status };
    } else if (envelope.action === "product") {
      const v = schemas.product.parse(envelope.data);
      const { id: pid, price, mrp, sku, imageUrl, categoryId, ...fields } = v;
      if (!(await tx.category.findUnique({ where: { id: categoryId } })))
        throw new AdminError("Choose an existing category.");
      const previous = pid
        ? await tx.product.findUnique({ where: { id: pid } })
        : null;
      if (fields.status === "PUBLISHED" && !imageUrl && !previous?.isDemo)
        throw new AdminError("Add a product image before publishing.");
      const previewMeta =
        previous?.isDemo &&
        previous.description &&
        typeof previous.description === "object" &&
        !Array.isArray(previous.description)
          ? previous.description
          : {};
      const data = {
        ...fields,
        description: { ...previewMeta, text: fields.description },
        publishedAt: fields.status === "PUBLISHED" ? new Date() : null,
      };
      const p = pid
        ? await tx.product.update({ where: { id: pid }, data })
        : await tx.product.create({ data });
      targetId = p.id;
      const variant = await tx.productVariant.findFirst({
        where: { productId: p.id, isDefault: true },
      });
      const vd = {
        sku,
        sellingPrice: price,
        mrp,
        active: fields.status === "PUBLISHED",
      };
      if (variant)
        await tx.productVariant.update({ where: { id: variant.id }, data: vd });
      else
        await tx.productVariant.create({
          data: {
            ...vd,
            productId: p.id,
            isDefault: true,
            inventory: { create: {} },
          },
        });
      await tx.productCategory.deleteMany({ where: { productId: p.id } });
      await tx.productCategory.create({
        data: { productId: p.id, categoryId },
      });
      await tx.productImage.deleteMany({
        where: { productId: p.id, variantId: null },
      });
      if (imageUrl)
        await tx.productImage.create({
          data: { productId: p.id, url: imageUrl, alt: p.title },
        });
      changes = { title: p.title, status: p.status };
    } else if (envelope.action === "category") {
      const { id: cid, ...data } = schemas.category.parse(envelope.data);
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(84271101)`;
      const row = cid
        ? await tx.category.update({ where: { id: cid }, data })
        : await tx.category.create({ data });
      targetId = row.id;
      changes = data;
    } else if (envelope.action === "stock") {
      const v = schemas.stock.parse(envelope.data);
      const prior = await tx.inventoryMovement.findUnique({
        where: { operationKey: v.operationKey },
      });
      if (prior) {
        if (
          prior.inventoryId !== v.id ||
          prior.onHandDelta !== v.delta ||
          prior.note !== v.note
        )
          throw new AdminError(
            "This operation key was already used for another adjustment.",
            409,
          );
        return { id: prior.inventoryId };
      }
      await tx.$queryRaw`SELECT id FROM "Inventory" WHERE id=${v.id}::uuid FOR UPDATE`;
      const inv = await tx.inventory.findUniqueOrThrow({ where: { id: v.id } });
      if (inv.onHand + v.delta < inv.reserved)
        throw new AdminError("Stock cannot fall below reserved quantity.");
      await tx.inventoryMovement.create({
        data: {
          inventoryId: v.id,
          onHandDelta: v.delta,
          reservedDelta: 0,
          reason: "ADJUSTMENT",
          note: v.note,
          operationKey: v.operationKey,
          actorId: user.id,
        },
      });
      await tx.inventory.update({
        where: { id: v.id },
        data: { verifiedAt: new Date() },
      });
      targetId = v.id;
      changes = { delta: v.delta, note: v.note };
    } else if (envelope.action === "coupon") {
      const { id: cid, ...data } = schemas.coupon.parse(envelope.data);
      const row = cid
        ? await tx.coupon.update({ where: { id: cid }, data })
        : await tx.coupon.create({ data });
      targetId = row.id;
      changes = { code: row.code, active: row.active };
    } else if (envelope.action === "banner") {
      const { id: bid, ...data } = schemas.banner.parse(envelope.data);
      const row = bid
        ? await tx.banner.update({ where: { id: bid }, data })
        : await tx.banner.create({ data });
      targetId = row.id;
      changes = { title: row.title, enabled: row.enabled };
    } else if (envelope.action === "settings") {
      const data = schemas.settings.parse(envelope.data);
      const row = await tx.storeSetting.upsert({
        where: { key: "store-profile" },
        create: { key: "store-profile", value: data, actorId: user.id },
        update: { value: data, actorId: user.id },
      });
      targetId = row.id;
      changes = { updated: "Store contact profile" };
    } else {
      const v = schemas.fulfill.parse(envelope.data);
      const prior = await tx.orderEvent.findUnique({
        where: { operationKey: v.operationKey },
      });
      if (prior) {
        if (prior.orderId !== v.id || prior.toStatus !== v.status)
          throw new AdminError(
            "This operation key was already used for another order update.",
            409,
          );
        return { id: prior.orderId };
      }
      await tx.$queryRaw`SELECT id FROM "Order" WHERE id=${v.id}::uuid FOR UPDATE`;
      const order = await tx.order.findUniqueOrThrow({
        where: { id: v.id },
        include: { items: true },
      });
      const next: Record<string, string> = {
        CONFIRMED: "PROCESSING",
        PROCESSING: "PACKED",
        PACKED: "SHIPPED",
        SHIPPED: "DELIVERED",
      };
      if (next[order.status] !== v.status)
        throw new AdminError(
          "Order changed or this transition is not allowed. Refresh and try again.",
        );
      if (v.status === "SHIPPED") {
        if (!v.courier || !v.trackingNumber)
          throw new AdminError("Courier and tracking number are required.");
        await tx.shipment.create({
          data: {
            orderId: order.id,
            status: "SHIPPED",
            courier: v.courier,
            trackingNumber: v.trackingNumber,
            shippedAt: new Date(),
            items: {
              create: order.items.map((i) => ({
                orderItemId: i.id,
                quantity: i.quantity,
              })),
            },
            events: {
              create: {
                status: "SHIPPED",
                note: v.note,
                operationKey: `shipment:${v.operationKey}`,
                occurredAt: new Date(),
              },
            },
          },
        });
      }
      if (v.status === "DELIVERED")
        await tx.shipment.updateMany({
          where: { orderId: order.id, status: "SHIPPED" },
          data: { status: "DELIVERED", deliveredAt: new Date() },
        });
      await tx.order.update({
        where: { id: order.id },
        data: { status: v.status },
      });
      await tx.orderEvent.create({
        data: {
          orderId: order.id,
          fromStatus: order.status,
          toStatus: v.status,
          reason: v.note,
          operationKey: v.operationKey,
          actorId: user.id,
        },
      });
      targetId = order.id;
      changes = { from: order.status, to: v.status };
    }
    await tx.auditLog.create({
      data: {
        action: `${envelope.action}.save`,
        targetType: envelope.action,
        targetId,
        actorId: user.id,
        changes,
      },
    });
    return { id: targetId };
  });
}
