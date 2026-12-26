# Unique Kids Zone

Indian baby products, toys, and kids fashion commerce platform.

## Current status

The responsive customer storefront and protected administrator portal are implemented. The official supplied logo appears on both. Admin includes real database-backed products, categories, inventory, order fulfilment, customers, payments, coupons, homepage banners, staff access, activity and settings.

Published admin products appear on the storefront. The bundled catalogue contains 325 labelled demo products across 13 categories (25 each), with five homepage collections of 20 products. It is available locally and on deployed sites when no database is configured or no published products are returned. Product artwork is included in `public/images/catalogue` and needs no external image service. Published database products take precedence over this display catalogue. Cart/address storage remains local to the browser. Customer checkout cannot create an order or collect payment yet.

## Run locally

```sh
nvm use
npm exec --yes --package=npm@11.7.0 -- npm ci --strict-peer-deps
npm run db:generate
npm run admin:setup
npm run dev -- --hostname 127.0.0.1 --port 3001
```

Open http://127.0.0.1:3001 or http://127.0.0.1:3001/admin. Local admin credentials are in `.local/admin-access.txt`. Setup requires PostgreSQL server tools on PATH, creates a private local database and random initial password, and preserves existing credentials. The storefront preview can also run without a database.

Customer login is at `/login` or the header’s Login / Signup button. With `LOCAL_CUSTOMER_OTP="true"` and a loopback `APP_URL` in development, enter a name and Indian mobile number; the six-digit local OTP appears and fills automatically, then Verify & login creates a database-backed session. No SMS is sent. Local OTP is disabled in production. Run `npm run catalog:demo` to populate the local demo catalogue idempotently; it does not create physical stock.

Use npm 11.7.0 for dependency installation. The host's npm 10.9.2 encountered a peer-resolution crash; `npm exec` above uses the pinned CLI without changing the global installation.

## Verify

```sh
npm run check
npm run test:db
npm run test:http
npm run test:e2e
npm run test:admin
```

`test:db` requires PostgreSQL server tools on PATH. It creates a private temporary cluster, applies migrations and seeds twice, runs database integration tests, stops the cluster, and removes its data. It never resets or uses your application `DATABASE_URL`.

Before browser tests, install Chromium once with `npx playwright install chromium --only-shell`. The browser suite checks real desktop and mobile interactions against the local development preview.

## Documentation

- [Administrator access, features and limits](docs/admin-portal.md)
- [Architecture and environment findings](docs/architecture.md)
- [Database design](docs/database-design.md)
- [Implementation and verification plan](docs/implementation-plan.md)
- [Installation, migrations and deployment](docs/setup.md)
- [Foundation verification report](docs/testing-report.md)
- [Storefront pages, preview boundaries and artwork prompts](docs/storefront-design.md)

The supplied homepage PNG is a visual reference. The separately supplied official logo is stored unchanged in `public/brand/unique-kids-zone.png`. Product prices, ratings, stock and promotional claims in reference artwork are not verified production catalogue data.

Customer order placement, payment/refund processing, production SMS authentication, courier/email integrations and production deployment remain unfinished. See [admin portal notes](docs/admin-portal.md) for exact operational boundaries.
