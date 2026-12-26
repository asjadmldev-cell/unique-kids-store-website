"use client";
/* eslint-disable @typescript-eslint/no-explicit-any -- This renderer handles serialized, permission-filtered entities from multiple admin resources. */
import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import {
  LayoutDashboard,
  Package,
  Tags,
  Boxes,
  ShoppingBag,
  Users,
  CreditCard,
  Ticket,
  Images,
  ChartNoAxesCombined,
  Settings,
  ShieldCheck,
  History,
  Search,
  Plus,
  ArrowUpRight,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Menu,
  X,
  Download,
  RefreshCw,
  Check,
  AlertTriangle,
  ExternalLink,
  Pencil,
  Upload,
  Store,
} from "lucide-react";
import { ProductArt } from "@/components/storefront/common";
import { generatedProductImage } from "@/features/storefront/generated-product-images";
import { BrandLogo } from "@/components/brand-logo";
const nav = [
  {
    key: "dashboard",
    label: "Overview",
    icon: LayoutDashboard,
    permission: "reports.read",
  },
  {
    key: "products",
    label: "Products",
    icon: Package,
    permission: "products.read",
  },
  {
    key: "categories",
    label: "Categories",
    icon: Tags,
    permission: "products.read",
  },
  {
    key: "inventory",
    label: "Inventory",
    icon: Boxes,
    permission: "inventory.read",
  },
  {
    key: "orders",
    label: "Orders",
    icon: ShoppingBag,
    permission: "orders.read",
  },
  {
    key: "customers",
    label: "Customers",
    icon: Users,
    permission: "customers.read",
  },
  {
    key: "payments",
    label: "Payments",
    icon: CreditCard,
    permission: "payments.read",
  },
  {
    key: "coupons",
    label: "Coupons",
    icon: Ticket,
    permission: "content.write",
  },
  {
    key: "banners",
    label: "Banners",
    icon: Images,
    permission: "content.write",
  },
  {
    key: "reports",
    label: "Reports",
    icon: ChartNoAxesCombined,
    permission: "reports.read",
  },
  {
    key: "team",
    label: "Team & roles",
    icon: ShieldCheck,
    permission: "users.manage",
  },
  {
    key: "activity",
    label: "Activity log",
    icon: History,
    permission: "users.manage",
  },
  {
    key: "settings",
    label: "Settings",
    icon: Settings,
    permission: "settings.write",
  },
];
const descriptions: Record<string, string> = {
  dashboard: "A clear view of your store. A little more room to grow.",
  products: "Create, price and publish the things little ones will love.",
  categories: "Make every little discovery easier to find.",
  inventory: "Keep your stock accurate, down to the last little detail.",
  orders: "Follow every order, from packing to happy doorsteps.",
  customers: "The people behind your store’s little moments.",
  payments: "Payment records and captured amounts from your orders.",
  coupons: "Create a little extra reason to smile.",
  banners: "Manage promotional artwork for your storefront.",
  reports: "Your business numbers, directly from your store records.",
  team: "Your store team and their assigned access roles.",
  activity: "A reliable record of changes made in your store.",
  settings: "The details that make this store yours.",
};
const titles: Record<string, string> = {
  dashboard: "Store overview",
  products: "Products",
  categories: "Categories",
  inventory: "Inventory",
  orders: "Orders",
  customers: "Customers",
  payments: "Payments",
  coupons: "Coupons",
  banners: "Storefront banners",
  reports: "Store reports",
  team: "Team & roles",
  activity: "Activity log",
  settings: "Store settings",
};
const money = (n: any) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2,
  }).format(Number(n ?? 0));
const date = (v: any) =>
  v
    ? new Date(v).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "—";
const status = (v: any) => (
  <span
    className={`a-status ${["ACTIVE", "PUBLISHED", "DELIVERED", "CAPTURED", "Enabled"].includes(String(v)) ? "green" : ["DRAFT", "PENDING", "PENDING_PAYMENT", "Disabled"].includes(String(v)) ? "amber" : ""}`}
  >
    {String(v ?? "—")
      .replaceAll("_", " ")
      .toLowerCase()}
  </span>
);
const field = (
  label: string,
  name: string,
  value: any = "",
  type = "text",
  props: Record<string, any> = {},
) => (
  <label key={name}>
    {label}
    <input
      name={name}
      type={type}
      defaultValue={value ?? ""}
      required
      {...props}
    />
  </label>
);
type User = {
  name: string;
  email: string;
  roles: string[];
  permissions: string[];
};
export function AdminPortal({
  section,
  user,
}: {
  section: string;
  user: User;
}) {
  const router = useRouter();
  const [data, setData] = useState<any>(null),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(true),
    [q, setQ] = useState(""),
    [page, setPage] = useState(1),
    [menu, setMenu] = useState(false),
    [toast, setToast] = useState("");
  const [editing, setEditing] = useState<any>(null),
    [action, setAction] = useState(""),
    [saving, setSaving] = useState(false),
    [formError, setFormError] = useState(""),
    [imageUrl, setImageUrl] = useState(""),
    [uploading, setUploading] = useState(false);
  const modal = useRef<HTMLDialogElement>(null),
    drawer = useRef<HTMLDialogElement>(null);
  const operation = useRef("");
  const load = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      setError("");
      try {
        const r = await fetch(
          `/api/admin/${section}?q=${encodeURIComponent(q)}&page=${page}`,
          { signal },
        );
        if (r.status === 401) {
          router.replace("/admin/login");
          return;
        }
        const result = await r.json();
        if (!r.ok) throw Error(result.error);
        setData(result);
      } catch (e) {
        if ((e as Error).name !== "AbortError")
          setError((e as Error).message || "Unable to load data.");
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [section, q, page, router],
  );
  useEffect(() => {
    const c = new AbortController();
    const t = setTimeout(() => load(c.signal), 200);
    return () => {
      clearTimeout(t);
      c.abort();
    };
  }, [load]);
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(""), 4000);
    return () => clearTimeout(t);
  }, [toast]);
  useEffect(() => {
    if (menu) drawer.current?.showModal();
    else drawer.current?.close();
  }, [menu]);
  const allowed = (p: string) => user.permissions.includes(p);
  function open(type: string, row: any = {}) {
    setAction(type);
    setEditing(row);
    setFormError("");
    setImageUrl(
      type === "banner" ? (row.desktopUrl ?? "") : (row.images?.[0]?.url ?? ""),
    );
    operation.current = crypto.randomUUID();
    modal.current?.showModal();
  }
  async function upload(file: File) {
    setUploading(true);
    setFormError("");
    try {
      const form = new FormData();
      form.set("file", file);
      const r = await fetch("/api/admin-upload", {
        method: "POST",
        body: form,
      });
      const result = await r.json();
      if (!r.ok) throw Error(result.error);
      setImageUrl(result.url);
    } catch (e) {
      setFormError((e as Error).message);
    } finally {
      setUploading(false);
    }
  }
  async function save(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSaving(true);
    setFormError("");
    const f = new FormData(e.currentTarget);
    const values: any = Object.fromEntries(f);
    if (editing?.id) values.id = editing.id;
    ["enabled", "active"].forEach((k) => {
      if (f.has(k + "Present")) {
        values[k] = f.has(k);
        delete values[k + "Present"];
      }
    });
    ["sortOrder", "delta"].forEach((k) => {
      if (k in values) values[k] = Number(values[k]);
    });
    ["startsAt", "expiresAt"].forEach((k) => {
      if (values[k]) values[k] = new Date(values[k]).toISOString();
    });
    if (action === "product") values.imageUrl = imageUrl;
    if (action === "banner") values.desktopUrl = imageUrl;
    if (action === "stock" || action === "fulfill")
      values.operationKey = operation.current;
    try {
      const r = await fetch("/api/admin/save", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action, data: values }),
      });
      const result = await r.json();
      if (!r.ok) throw Error(result.error);
      modal.current?.close();
      setToast("Changes saved successfully");
      await load();
    } catch (e) {
      setFormError((e as Error).message);
    } finally {
      setSaving(false);
    }
  }
  async function logout() {
    const r = await fetch("/api/auth/sign-out", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    });
    if (r.ok) {
      window.location.assign(
        new URL("/admin/login", window.location.origin).href,
      );
    } else setToast("Could not sign out. Please try again.");
  }
  const links = (
    <>
      <div className="admin-brand">
        <Link href="/admin">
          <BrandLogo priority />
        </Link>
        <span>STORE ADMIN</span>
      </div>
      <nav aria-label="Admin navigation">
        {nav
          .filter((n) => allowed(n.permission))
          .map((n) => (
            <Link
              key={n.key}
              href={n.key === "dashboard" ? "/admin" : `/admin/${n.key}`}
              className={section === n.key ? "active" : ""}
              onClick={() => setMenu(false)}
              aria-current={section === n.key ? "page" : undefined}
            >
              <n.icon size={19} />
              {n.label}
              {n.key === "orders" && data?.orders > 0 && (
                <small>{data.orders}</small>
              )}
            </Link>
          ))}
      </nav>
      <div className="sidebar-bottom">
        <Link href="/" target="_blank">
          <Store size={18} />
          View storefront
          <ExternalLink size={14} />
        </Link>
        <button onClick={logout}>
          <LogOut size={18} />
          Sign out
        </button>
      </div>
    </>
  );
  const addAction =
    section === "products" && allowed("products.write")
      ? "product"
      : section === "categories" && allowed("products.write")
        ? "category"
        : section === "coupons"
          ? "coupon"
          : section === "banners"
            ? "banner"
            : section === "team"
              ? "staff"
              : "";
  function download() {
    if (!data?.rows?.length) return;
    const flat = data.rows.map((r: any) =>
      section === "products"
        ? {
            title: r.title,
            sku: r.variants?.[0]?.sku,
            price: r.variants?.[0]?.sellingPrice,
            status: r.status,
          }
        : section === "orders"
          ? {
              order: r.number,
              status: r.status,
              total: r.total,
              date: r.createdAt,
            }
          : Object.fromEntries(
              Object.entries(r).filter(
                ([, v]) => v === null || typeof v !== "object",
              ),
            ),
    );
    const keys = Object.keys(flat[0]);
    const escape = (v: any) =>
      `"${String(v ?? "")
        .replace(/^[=+@-]/, "'$&")
        .replaceAll('"', '""')}"`;
    const blob = new Blob(
      [
        "\uFEFF" +
          [
            keys.map(escape).join(","),
            ...flat.map((r: any) => keys.map((k) => escape(r[k])).join(",")),
          ].join("\n"),
      ],
      { type: "text/csv;charset=utf-8" },
    );
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `unique-kids-zone-${section}-page-${page}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }
  const cols: Record<string, string[]> = {
    products: ["Product", "SKU", "Price", "Stock", "Status", ""],
    categories: ["Category", "Slug", "Products", "Visibility", ""],
    inventory: [
      "Product / SKU",
      "On hand",
      "Reserved",
      "Available",
      "Status",
      "",
    ],
    orders: ["Order", "Customer", "Placed on", "Total", "Status", ""],
    customers: ["Customer", "Email", "Phone", "Orders", "Joined"],
    payments: ["Order", "Method", "Amount", "Captured", "Status", "Date"],
    coupons: ["Code", "Discount", "Minimum order", "Expires", "Status", ""],
    banners: ["Banner", "Destination", "Order", "Visibility", ""],
    team: ["Name", "Email", "Roles", "Status", ""],
    activity: ["Action", "Staff member", "Record", "Date"],
  };
  function cells(r: any): React.ReactNode[] {
    switch (section) {
      case "products": {
        const v = r.variants?.find((x: any) => x.isDefault) ?? r.variants?.[0];
        return [
          <div className="a-product" key="product">
            {r.isDemo ? (
              <ProductArt
                className="a-demo-art"
                src={r.images?.[0]?.url && !r.images[0].url.startsWith("/images/demo-") ? r.images[0].url : generatedProductImage(r.slug)}
                index={Number(r.description?.previewImage ?? -1)}
                label={r.title}
              />
            ) : r.images?.[0]?.url ? (
              <Image
                unoptimized
                width={160}
                height={160}
                src={r.images[0].url}
                alt=""
              />
            ) : (
              <span>
                <Package size={22} />
              </span>
            )}
            <div>
              <b>{r.title}</b>
              <small>
                {r.isDemo ? "Demo · " : ""}/{r.slug}
              </small>
            </div>
          </div>,
          v?.sku ?? "—",
          money(v?.sellingPrice),
          v?.inventory ? v.inventory.onHand - v.inventory.reserved : 0,
          status(r.status),
          allowed("products.write") ? (
            <button
              className="a-icon"
              aria-label={`Edit ${r.title}`}
              onClick={() => open("product", r)}
            >
              <Pencil size={16} />
            </button>
          ) : null,
        ];
      }
      case "categories":
        return [
          <b key="name">{r.name}</b>,
          r.slug,
          r._count.products,
          status(r.enabled ? "Enabled" : "Disabled"),
          allowed("products.write") ? (
            <button
              className="a-icon"
              aria-label={`Edit ${r.name}`}
              onClick={() => open("category", r)}
            >
              <Pencil size={16} />
            </button>
          ) : null,
        ];
      case "inventory":
        return [
          <div key="name">
            <b>{r.variant.product.title}</b>
            <small>{r.variant.sku}</small>
          </div>,
          r.onHand,
          r.reserved,
          r.onHand - r.reserved,
          status(
            r.variant.product.isDemo
              ? "DEMO"
              : r.onHand - r.reserved <= r.lowStockThreshold
                ? "LOW STOCK"
                : "AVAILABLE",
          ),
          allowed("inventory.write") ? (
            <button className="a-btn small" onClick={() => open("stock", r)}>
              Adjust stock
            </button>
          ) : null,
        ];
      case "orders":
        return [
          <b key="order">#{r.number}</b>,
          r.customer.name ?? r.customer.email,
          date(r.placedAt),
          money(r.total),
          status(r.status),
          <button
            key="view"
            className="a-btn small"
            onClick={() => open("fulfill", r)}
          >
            View order
          </button>,
        ];
      case "customers":
        return [
          r.name ?? "Guest",
          r.email ?? "—",
          r.phone ?? "—",
          r._count.orders,
          date(r.createdAt),
        ];
      case "payments":
        return [
          r.order.number,
          r.method,
          money(r.amount),
          money(r.capturedAmount),
          status(r.status),
          date(r.createdAt),
        ];
      case "coupons":
        return [
          <b key="code">{r.code}</b>,
          r.type === "PERCENTAGE" ? `${r.value}%` : money(r.value),
          money(r.minimumOrder),
          date(r.expiresAt),
          status(r.active ? "ACTIVE" : "DISABLED"),
          <button
            key="edit"
            className="a-icon"
            aria-label={`Edit ${r.code}`}
            onClick={() => open("coupon", r)}
          >
            <Pencil size={16} />
          </button>,
        ];
      case "banners":
        return [
          <div className="a-product" key="banner">
            <Image
              unoptimized
              width={160}
              height={160}
              src={r.desktopUrl}
              alt=""
            />
            <b>{r.title}</b>
          </div>,
          r.ctaDestination,
          r.sortOrder,
          status(r.enabled ? "Enabled" : "Disabled"),
          <button
            key="edit"
            className="a-icon"
            aria-label={`Edit ${r.title}`}
            onClick={() => open("banner", r)}
          >
            <Pencil size={16} />
          </button>,
        ];
      case "team":
        return [
          r.name,
          r.email,
          r.roles.map((x: any) => x.role.name).join(", "),
          status(r.status),
          r.email !== user.email ? (
            <button
              key="edit"
              className="a-icon"
              aria-label={`Edit ${r.name}`}
              onClick={() => open("staff", r)}
            >
              <Pencil size={16} />
            </button>
          ) : (
            <small>You</small>
          ),
        ];
      default:
        return [
          r.action,
          r.actor?.name ?? "System",
          <code key="id">
            {r.targetType} · {r.targetId.slice(0, 8)}
          </code>,
          date(r.createdAt),
        ];
    }
  }
  const nextStatus: Record<string, string> = {
    CONFIRMED: "PROCESSING",
    PROCESSING: "PACKED",
    PACKED: "SHIPPED",
    SHIPPED: "DELIVERED",
  };
  return (
    <div className="admin-layout">
      <aside className="admin-sidebar">{links}</aside>
      <dialog
        ref={drawer}
        className="admin-drawer"
        onClose={() => setMenu(false)}
      >
        <button
          className="drawer-close a-icon"
          aria-label="Close navigation"
          onClick={() => setMenu(false)}
        >
          <X />
        </button>
        {links}
      </dialog>
      <div className="admin-workspace">
        <header className="admin-topbar">
          <button
            className="admin-mobile-toggle a-icon"
            aria-label="Open admin navigation"
            onClick={() => setMenu(true)}
          >
            <Menu />
          </button>
          <div className="admin-breadcrumb">
            Workspace <ChevronRight size={14} />
            <b>{titles[section]}</b>
          </div>
          <div className="admin-topright">
            <span className="store-connected">
              <i />
              Store workspace
            </span>
            <span className="admin-avatar">{user.name.slice(0, 1)}</span>
            <div>
              <b>{user.name}</b>
              <small>{user.roles.join(", ")}</small>
            </div>
          </div>
        </header>
        <main id="main" className="admin-content">
          <div className="admin-page-heading">
            <div>
              <span className="a-eyebrow">YOUR STORE, AT YOUR FINGERTIPS</span>
              <h1>{titles[section]}</h1>
              <p>{descriptions[section]}</p>
            </div>
            <div className="a-heading-actions">
              {addAction ? (
                <button
                  className="a-btn primary"
                  onClick={() => open(addAction)}
                >
                  <Plus size={18} />
                  Add {addAction}
                </button>
              ) : (
                <button
                  className="a-btn"
                  onClick={() => load()}
                  disabled={loading}
                >
                  <RefreshCw size={16} />
                  Refresh
                </button>
              )}
            </div>
          </div>
          {error ? (
            <div className="a-error" role="alert">
              {error}
              <button className="a-btn small" onClick={() => load()}>
                Try again
              </button>
            </div>
          ) : loading ? (
            <div className="a-loading" aria-live="polite">
              <RefreshCw className="spin" />
              Loading your store…
            </div>
          ) : data && (section === "dashboard" || section === "reports") ? (
            <>
              <div className="a-metrics">
                {[
                  [
                    "Captured payments",
                    money(data.revenue),
                    CreditCard,
                    "Recorded gross captures",
                  ],
                  [
                    "Total orders",
                    data.orders,
                    ShoppingBag,
                    "All order statuses",
                  ],
                  [
                    "Products",
                    data.products,
                    Package,
                    "Active catalogue records",
                  ],
                  [
                    "Customers",
                    data.customers,
                    Users,
                    "Registered customer records",
                  ],
                ].map(([title, value, Icon, note]: any) => (
                  <div className="a-metric" key={title}>
                    <div>
                      <span>{title}</span>
                      <Icon size={20} />
                    </div>
                    <strong>{value}</strong>
                    <small>{note}</small>
                  </div>
                ))}
              </div>
              <div className="a-dashboard-grid">
                <section className="a-panel">
                  <div className="a-panel-heading">
                    <div>
                      <h2>Recent orders</h2>
                      <p>The latest little journeys from your store</p>
                    </div>
                    {allowed("orders.read") && (
                      <Link href="/admin/orders">
                        View all <ArrowRight size={15} />
                      </Link>
                    )}
                  </div>
                  {data.recent.length ? (
                    <div className="a-table-scroll">
                      <table>
                        <thead>
                          <tr>
                            <th>Order</th>
                            <th>Customer</th>
                            <th>Total</th>
                            <th>Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {data.recent.map((r: any) => (
                            <tr key={r.id}>
                              <td>#{r.number}</td>
                              <td>{r.customer.name ?? "Guest"}</td>
                              <td>{money(r.total)}</td>
                              <td>{status(r.status)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  ) : (
                    <Empty
                      icon={ShoppingBag}
                      title="Your next chapter starts here"
                      text="When your store receives orders, you’ll see them here."
                    />
                  )}
                </section>
                <section className="a-panel">
                  <div className="a-panel-heading">
                    <div>
                      <h2>Quick actions</h2>
                      <p>A little less clicking, a little more doing</p>
                    </div>
                  </div>
                  <div className="a-quick-actions">
                    {[
                      [
                        "products",
                        "Add your products",
                        "Build your little collection",
                        Package,
                      ],
                      [
                        "inventory",
                        "Review your stock",
                        "Keep shelves ready for smiles",
                        Boxes,
                      ],
                      [
                        "banners",
                        "Refresh your storefront",
                        "Give your next offer a spotlight",
                        Images,
                      ],
                    ]
                      .filter(([key]) =>
                        nav.find((n) => n.key === key && allowed(n.permission)),
                      )
                      .map(([key, title, note, Icon]: any) => (
                        <Link key={key} href={`/admin/${key}`}>
                          <span>
                            <Icon size={20} />
                          </span>
                          <div>
                            <b>{title}</b>
                            <small>{note}</small>
                          </div>
                          <ArrowUpRight size={18} />
                        </Link>
                      ))}
                  </div>
                </section>
                <section className="a-panel">
                  <div className="a-panel-heading">
                    <div>
                      <h2>Stock that needs attention</h2>
                      <p>
                        Available quantities at or below the alert threshold
                      </p>
                    </div>
                    <span className="a-count">{data.lowStock.length}</span>
                  </div>
                  {data.lowStock.length ? (
                    <div className="a-stock-list">
                      {data.lowStock.map((r: any) => (
                        <Link href="/admin/inventory" key={r.id}>
                          <span>
                            <b>{r.variant.product.title}</b>
                            <small>{r.variant.sku}</small>
                          </span>
                          <span className="a-status amber">
                            {r.onHand - r.reserved} left
                          </span>
                        </Link>
                      ))}
                    </div>
                  ) : (
                    <Empty
                      icon={Boxes}
                      title="All clear for now"
                      text="Low-stock products will appear here as you add inventory."
                    />
                  )}
                </section>
                <section className="a-panel">
                  <div className="a-panel-heading">
                    <div>
                      <h2>
                        {section === "reports"
                          ? "Order distribution"
                          : "Store activity"}
                      </h2>
                      <p>
                        {section === "reports"
                          ? "Current order statuses"
                          : "Recent catalogue and store updates"}
                      </p>
                    </div>
                  </div>
                  {section === "reports" ? (
                    <div className="a-stock-list">
                      {data.statuses.length ? (
                        data.statuses.map((s: any) => (
                          <div key={s.status}>
                            {status(s.status)}
                            <b>{s._count}</b>
                          </div>
                        ))
                      ) : (
                        <Empty
                          icon={ChartNoAxesCombined}
                          title="Ready for your first numbers"
                          text="Reports populate from actual orders and payments."
                        />
                      )}
                    </div>
                  ) : data.activity.length ? (
                    <div className="a-activity">
                      {data.activity.map((r: any) => (
                        <div key={r.id}>
                          <span>
                            <Check size={14} />
                          </span>
                          <div>
                            <b>{r.action.replace(".save", " updated")}</b>
                            <small>
                              {r.actor?.name ?? "System"} · {date(r.createdAt)}
                            </small>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <Empty
                      icon={History}
                      title="A fresh start"
                      text="Changes to your store will appear in your activity history."
                    />
                  )}
                </section>
              </div>
              <div className="a-notice">
                <ShieldCheck size={18} />
                <p>
                  These figures use your database records. Captured payments are
                  gross amounts before refunds. Online payments and customer
                  checkout require separate integration.
                </p>
              </div>
            </>
          ) : data && section === "settings" ? (
            <SettingsPanel
              data={data}
              onEdit={() => open("settings", data.settings?.value ?? {})}
            />
          ) : data ? (
            <section className="a-panel">
              <div className="a-table-tools">
                <div className="a-search">
                  <Search size={18} />
                  <input
                    aria-label={`Search ${section}`}
                    placeholder={`Search ${section}…`}
                    value={q}
                    onChange={(e) => {
                      setQ(e.target.value);
                      setPage(1);
                    }}
                  />
                </div>
                <span>{data.total ?? 0} records</span>
                <button
                  className="a-btn small"
                  disabled={!data.rows?.length}
                  onClick={download}
                >
                  <Download size={16} />
                  Export page
                </button>
              </div>
              {data.rows?.length ? (
                <div className="a-table-scroll">
                  <table>
                    <thead>
                      <tr>
                        {cols[section]?.map((c, i) => (
                          <th key={i}>
                            {c || <span className="sr-only">Actions</span>}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {data.rows.map((r: any) => (
                        <tr key={r.id}>
                          {cells(r).map((c, i) => (
                            <td key={i}>{c}</td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <Empty
                  icon={nav.find((n) => n.key === section)?.icon ?? Package}
                  title={q ? "No matching records" : `No ${section} yet`}
                  text={
                    q
                      ? "Try another search or clear your filters."
                      : section === "products"
                        ? "Add your first product with an image, price and category."
                        : "Your store records will appear here as your business grows."
                  }
                  action={
                    addAction ? (
                      <button
                        className="a-btn primary"
                        onClick={() => open(addAction)}
                      >
                        <Plus size={17} />
                        Add {addAction}
                      </button>
                    ) : undefined
                  }
                />
              )}
              <div className="a-pagination">
                <span>
                  Page {page} of{" "}
                  {Math.max(1, Math.ceil((data.total ?? 0) / 25))}
                </span>
                <div>
                  <button
                    className="a-icon"
                    aria-label="Previous page"
                    disabled={page === 1}
                    onClick={() => setPage(page - 1)}
                  >
                    <ChevronLeft size={18} />
                  </button>
                  <button
                    className="a-icon"
                    aria-label="Next page"
                    disabled={page * 25 >= (data.total ?? 0)}
                    onClick={() => setPage(page + 1)}
                  >
                    <ChevronRight size={18} />
                  </button>
                </div>
              </div>
              {section === "banners" && (
                <p className="a-table-note">
                  Enabled banners appear above the homepage hero. Disable a
                  banner to hide it.
                </p>
              )}
              {section === "coupons" && (
                <p className="a-table-note">
                  Coupons are saved for checkout integration. They do not alter
                  the storefront’s sample cart.
                </p>
              )}
              {section === "team" && (
                <p className="a-table-note">
                  Role changes and suspension sign out that staff member
                  immediately. Share initial passwords privately.
                </p>
              )}
            </section>
          ) : null}
          <footer className="admin-footer">
            <span>Unique Kids Zone · Made for little smiles</span>
            <span>Store administration</span>
          </footer>
        </main>
      </div>
      <dialog
        ref={modal}
        className="a-modal"
        onCancel={(e) => {
          if (saving) e.preventDefault();
        }}
      >
        <div className="a-modal-heading">
          <div>
            <span className="a-eyebrow">STORE MANAGEMENT</span>
            <h2>
              {action === "stock"
                ? "Adjust inventory"
                : action === "fulfill"
                  ? `Order #${editing?.number ?? ""}`
                  : `${editing?.id ? "Edit" : "Add"} ${action === "settings" ? "store details" : action}`}
            </h2>
          </div>
          <button
            className="a-icon"
            aria-label="Close form"
            disabled={saving}
            onClick={() => modal.current?.close()}
          >
            <X size={20} />
          </button>
        </div>
        {editing && (
          <form key={`${action}-${editing.id ?? "new"}`} onSubmit={save}>
            <div className="a-form-content">
              {action === "staff" && (
                <>
                  {field("Staff name", "name", editing.name)}
                  {field("Email address", "email", editing.email, "email")}
                  <div className="a-form-grid">
                    <label>
                      Role
                      <select
                        required
                        name="roleId"
                        defaultValue={editing.roles?.[0]?.roleId ?? ""}
                      >
                        <option value="" disabled>
                          Choose access role
                        </option>
                        {data?.roles?.map((r: any) => (
                          <option key={r.id} value={r.id}>
                            {r.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Account status
                      <select
                        name="status"
                        defaultValue={editing.status ?? "ACTIVE"}
                      >
                        <option value="ACTIVE">Active</option>
                        <option value="SUSPENDED">Suspended</option>
                      </select>
                    </label>
                  </div>
                  {field(
                    editing.id
                      ? "New password (leave blank to keep current)"
                      : "Initial password",
                    "password",
                    "",
                    "password",
                    {
                      required: !editing.id,
                      minLength: 12,
                      maxLength: 128,
                      autoComplete: "new-password",
                    },
                  )}
                  <p className="a-field-note">
                    Use at least 12 characters. No email is sent automatically.
                    Share the password privately with the staff member.
                  </p>
                </>
              )}
              {action === "product" && (
                <>
                  <div className="a-upload">
                    {imageUrl ? (
                      <Image
                        unoptimized
                        width={160}
                        height={160}
                        src={imageUrl}
                        alt="Product preview"
                      />
                    ) : (
                      <Package size={40} />
                    )}
                    <div>
                      <b>Product image</b>
                      <p>JPEG, PNG or WebP · up to 5 MB</p>
                      <label className="a-btn small">
                        <Upload size={15} />
                        {uploading ? "Uploading…" : "Upload image"}
                        <input
                          type="file"
                          accept="image/png,image/jpeg,image/webp"
                          disabled={uploading}
                          onChange={(e) => {
                            if (e.target.files?.[0]) upload(e.target.files[0]);
                          }}
                          hidden
                        />
                      </label>
                    </div>
                  </div>
                  <label>
                    Image URL
                    <input
                      value={imageUrl}
                      type="text"
                      onChange={(e) => setImageUrl(e.target.value)}
                      placeholder="Upload a photo or paste an HTTPS image URL"
                    />
                  </label>
                  {field("Product name", "title", editing.title)}
                  <div className="a-form-grid">
                    {field("URL slug", "slug", editing.slug, "text", {
                      placeholder: "rainbow-stacking-rings",
                      pattern: "[a-z0-9]+(-[a-z0-9]+)*",
                    })}
                    {field("SKU", "sku", editing.variants?.[0]?.sku)}
                  </div>
                  <label>
                    Description
                    <textarea
                      name="description"
                      defaultValue={editing.description?.text ?? ""}
                      rows={4}
                    />
                  </label>
                  <div className="a-form-grid">
                    {field(
                      "Selling price (₹)",
                      "price",
                      editing.variants?.[0]?.sellingPrice,
                      "number",
                      { min: 0, step: "0.01" },
                    )}
                    {field(
                      "MRP (₹)",
                      "mrp",
                      editing.variants?.[0]?.mrp,
                      "number",
                      { min: 0, step: "0.01" },
                    )}
                    <label>
                      Category
                      <select
                        aria-label="Category"
                        name="categoryId"
                        required
                        defaultValue={editing.categories?.[0]?.categoryId ?? ""}
                      >
                        <option value="" disabled>
                          Choose a category
                        </option>
                        {data?.categories?.map((c: any) => (
                          <option value={c.id} key={c.id}>
                            {c.name}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      Publication status
                      <select
                        aria-label="Publication status"
                        name="status"
                        defaultValue={editing.status ?? "DRAFT"}
                      >
                        <option value="DRAFT">Draft</option>
                        <option value="PUBLISHED">Published</option>
                        <option value="ARCHIVED">Archived</option>
                      </select>
                    </label>
                  </div>
                  <p className="a-field-note">
                    New products start with zero stock. Update quantities under
                    Inventory after saving.
                  </p>
                </>
              )}
              {action === "category" && (
                <>
                  {field("Category name", "name", editing.name)}
                  {field("URL slug", "slug", editing.slug, "text", {
                    pattern: "[a-z0-9]+(-[a-z0-9]+)*",
                  })}
                  <label>
                    Description
                    <textarea
                      name="description"
                      defaultValue={editing.description ?? ""}
                    />
                  </label>
                  {field(
                    "Display order",
                    "sortOrder",
                    editing.sortOrder ?? 0,
                    "number",
                    { min: 0, max: 999 },
                  )}
                  <Toggle
                    name="enabled"
                    label="Show category in catalogue"
                    checked={editing.enabled}
                  />
                </>
              )}
              {action === "stock" && (
                <>
                  <div className="a-form-callout">
                    <b>{editing.variant?.product.title}</b>
                    <p>
                      {editing.variant?.sku} · On hand: {editing.onHand} ·
                      Reserved: {editing.reserved}
                    </p>
                  </div>
                  {field("Quantity adjustment", "delta", "", "number", {
                    placeholder: "e.g. 10 to add, -2 to remove",
                    min: -100000,
                    max: 100000,
                  })}
                  <label>
                    Reason for adjustment
                    <textarea
                      required
                      minLength={5}
                      name="note"
                      placeholder="Received new stock, damaged item, physical count correction…"
                    />
                  </label>
                  <p className="a-field-note">
                    Every adjustment is permanently recorded with your name and
                    reason.
                  </p>
                  {editing.movements?.length > 0 && (
                    <div className="a-stock-history">
                      <h3>Recent movements</h3>
                      {editing.movements.map((m: any) => (
                        <p key={m.id}>
                          <b>
                            {m.onHandDelta > 0 ? "+" : ""}
                            {m.onHandDelta}
                          </b>{" "}
                          {m.note} <small>{date(m.createdAt)}</small>
                        </p>
                      ))}
                    </div>
                  )}
                </>
              )}
              {action === "coupon" && (
                <>
                  {field("Coupon code", "code", editing.code, "text", {
                    pattern: "[A-Z0-9_-]{3,30}",
                    placeholder: "LITTLEJOY",
                  })}
                  <div className="a-form-grid">
                    <label>
                      Discount type
                      <select
                        name="type"
                        defaultValue={editing.type ?? "PERCENTAGE"}
                      >
                        <option value="PERCENTAGE">Percentage</option>
                        <option value="FIXED">Fixed amount (₹)</option>
                      </select>
                    </label>
                    {field("Discount value", "value", editing.value, "number", {
                      min: "0.01",
                      step: "0.01",
                    })}
                    {field(
                      "Minimum order (₹)",
                      "minimumOrder",
                      editing.minimumOrder ?? 0,
                      "number",
                      { min: 0, step: "0.01" },
                    )}
                  </div>
                  <div className="a-form-grid">
                    {field(
                      "Starts at",
                      "startsAt",
                      localDate(editing.startsAt),
                      "datetime-local",
                    )}
                    {field(
                      "Expires at",
                      "expiresAt",
                      localDate(editing.expiresAt),
                      "datetime-local",
                    )}
                  </div>
                  <Toggle
                    name="active"
                    label="Activate coupon"
                    checked={editing.active}
                  />
                </>
              )}
              {action === "banner" && (
                <>
                  {field("Banner title", "title", editing.title)}
                  {field("Subtitle", "subtitle", editing.subtitle, "text", {
                    required: false,
                  })}
                  <label>
                    Banner image URL
                    <input
                      required
                      value={imageUrl}
                      onChange={(e) => setImageUrl(e.target.value)}
                      placeholder="https://…"
                    />
                  </label>
                  <label className="a-btn small">
                    <Upload size={15} />
                    {uploading ? "Uploading…" : "Upload banner"}
                    <input
                      hidden
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={(e) => {
                        if (e.target.files?.[0]) upload(e.target.files[0]);
                      }}
                    />
                  </label>
                  {imageUrl && (
                    <Image
                      unoptimized
                      width={160}
                      height={160}
                      className="a-banner-preview"
                      src={imageUrl}
                      alt="Banner preview"
                    />
                  )}
                  {field("Image description", "alt", editing.alt)}
                  <div className="a-form-grid">
                    {field(
                      "Button text",
                      "ctaText",
                      editing.ctaText ?? "Shop now",
                    )}
                    {field(
                      "Link destination",
                      "ctaDestination",
                      editing.ctaDestination ?? "/products",
                    )}
                  </div>
                  {field(
                    "Display order",
                    "sortOrder",
                    editing.sortOrder ?? 0,
                    "number",
                    { min: 0, max: 999 },
                  )}
                  <Toggle
                    name="enabled"
                    label="Enable banner"
                    checked={editing.enabled}
                  />
                </>
              )}
              {action === "settings" && (
                <>
                  {field(
                    "Store name",
                    "name",
                    editing.name ?? "Unique Kids Zone",
                  )}
                  {field(
                    "Support email",
                    "supportEmail",
                    editing.supportEmail,
                    "email",
                  )}
                  {field("Support phone", "phone", editing.phone, "tel", {
                    pattern: "[6-9][0-9]{9}",
                    maxLength: 10,
                  })}
                  <label>
                    Store address
                    <textarea
                      name="address"
                      required
                      minLength={10}
                      defaultValue={editing.address ?? ""}
                    />
                  </label>
                </>
              )}
              {action === "fulfill" && (
                <>
                  <div className="a-form-callout">
                    {status(editing.status)}
                    <p>
                      {editing.customer?.name} · {editing.customer?.email}
                    </p>
                    <b>Total {money(editing.total)}</b>
                  </div>
                  <h3>Delivery address</h3>
                  <p className="a-field-note">
                    {Object.values(editing.shippingAddressSnapshot ?? {})
                      .filter((v) => typeof v === "string")
                      .join(", ") || "No delivery address recorded"}
                  </p>
                  {editing.shipments?.map((s: any) => (
                    <div className="a-form-callout" key={s.id}>
                      <b>{s.courier ?? "Shipment"}</b>
                      <p>
                        Tracking: {s.trackingNumber ?? "Pending"} ·{" "}
                        {s.status.toLowerCase()}
                      </p>
                    </div>
                  ))}
                  <h3>Order items</h3>
                  {editing.items?.map((i: any) => (
                    <p className="a-order-item" key={i.id}>
                      <span>
                        {i.title ?? i.titleSnapshot ?? i.sku} × {i.quantity}
                      </span>
                      <b>{money(i.lineTotal ?? i.total)}</b>
                    </p>
                  ))}
                  {allowed("orders.fulfill") && nextStatus[editing.status] ? (
                    <>
                      <label>
                        Next status
                        <select name="status">
                          <option value={nextStatus[editing.status]}>
                            {nextStatus[editing.status].replaceAll("_", " ")}
                          </option>
                        </select>
                      </label>
                      {field("Courier", "courier", "", "text", {
                        required: editing.status === "PACKED",
                      })}
                      {field("Tracking number", "trackingNumber", "", "text", {
                        required: editing.status === "PACKED",
                      })}
                      <label>
                        Fulfilment note
                        <textarea name="note" required minLength={3} />
                      </label>
                    </>
                  ) : (
                    <p className="a-field-note">
                      No fulfilment action is available for this order status.
                    </p>
                  )}
                  <h3>Order history</h3>
                  {editing.events?.map((ev: any) => (
                    <p key={ev.id}>
                      {status(ev.toStatus)} {ev.reason}{" "}
                      <small>{date(ev.createdAt)}</small>
                    </p>
                  ))}
                </>
              )}
              {formError && (
                <p className="a-error" role="alert">
                  <AlertTriangle size={17} />
                  {formError}
                </p>
              )}
            </div>
            <div className="a-modal-footer">
              <button
                className="a-btn"
                type="button"
                disabled={saving}
                onClick={() => modal.current?.close()}
              >
                Cancel
              </button>
              {(action !== "fulfill" ||
                (allowed("orders.fulfill") && nextStatus[editing.status])) && (
                <button
                  className="a-btn primary"
                  disabled={saving || uploading}
                >
                  {saving ? "Saving…" : "Save changes"}
                  <Check size={17} />
                </button>
              )}
            </div>
          </form>
        )}
      </dialog>
      {toast && (
        <div role="status" className="a-toast">
          <Check size={18} />
          {toast}
        </div>
      )}
    </div>
  );
}
function localDate(value?: string) {
  if (!value) return "";
  const d = new Date(value);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}
function Toggle({
  name,
  label,
  checked,
}: {
  name: string;
  label: string;
  checked: boolean;
}) {
  return (
    <label className="a-check">
      <input hidden name={`${name}Present`} value="1" readOnly />
      <input name={name} type="checkbox" defaultChecked={checked} />
      {label}
    </label>
  );
}
function Empty({
  icon: Icon,
  title,
  text,
  action,
}: {
  icon: any;
  title: string;
  text: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="a-empty">
      <div>
        <Icon size={28} />
      </div>
      <h3>{title}</h3>
      <p>{text}</p>
      {action}
    </div>
  );
}
function SettingsPanel({ data, onEdit }: { data: any; onEdit: () => void }) {
  const [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false);
  async function change(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true);
    setMessage("");
    const form = e.currentTarget;
    const f = new FormData(form);
    try {
      const r = await fetch("/api/auth/change-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          currentPassword: f.get("currentPassword"),
          newPassword: f.get("newPassword"),
          revokeOtherSessions: true,
        }),
      });
      setMessage(
        r.ok
          ? "Password changed successfully."
          : "Could not change password. Check your current password and try again.",
      );
      if (r.ok) form.reset();
    } catch {
      setMessage("Unable to connect. Please try again.");
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="a-settings-grid">
      <section className="a-panel a-settings-card">
        <h2>Store profile</h2>
        <p>Contact details for your store records.</p>
        <dl>
          {Object.entries(
            data.settings?.value ?? {
              name: "Unique Kids Zone",
              supportEmail: "Not configured",
              phone: "Not configured",
              address: "Not configured",
            },
          ).map(([k, v]: any) => (
            <div key={k}>
              <dt>{k.replace(/([A-Z])/g, " $1")}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
        <button className="a-btn primary" onClick={onEdit}>
          <Pencil size={16} />
          Edit store details
        </button>
      </section>
      <section className="a-panel a-settings-card">
        <h2>Account security</h2>
        <p>Signed in as {data.user.email}</p>
        <form onSubmit={change}>
          {field("Current password", "currentPassword", "", "password", {
            autoComplete: "current-password",
          })}
          {field("New password", "newPassword", "", "password", {
            minLength: 12,
            maxLength: 128,
            autoComplete: "new-password",
          })}
          <small>
            Use at least 12 characters. Other sessions will be signed out.
          </small>
          {message && (
            <p role="status" className="a-field-note">
              {message}
            </p>
          )}
          <button className="a-btn" disabled={busy}>
            <ShieldCheck size={16} />
            {busy ? "Updating…" : "Change password"}
          </button>
        </form>
      </section>
    </div>
  );
}
