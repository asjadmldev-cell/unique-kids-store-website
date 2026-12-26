# Implementation and verification plan

## Delivery approach

Build in dependency order, completing each module's database behavior, authorization, validation, UI and meaningful tests before moving to its dependent module. No public CRM or employee ERP scope is included.

Phases 0 and 1 have been implemented. Phase 1 verification is recorded in [the testing report](testing-report.md). Phases 2–10 remain planned work, not delivered functionality.

| Phase | What and why | How | Completion evidence |
| --- | --- | --- | --- |
| 0 — Inspection and design | Establish the actual starting point and prevent premature UI work | Inspect environment/assets, verify candidate versions, document architecture and logical schema | Planning documents and explicit unknowns; complete |
| 1 — Foundation | Create a reproducible application and durable data model | Next.js/TypeScript/Tailwind/shadcn setup; exact pins and lockfile; environment validation; Prisma schema/migrations; test database; CI; .env.example | Dependency resolution without forced peers; lint/typecheck/build; schema validation; clean database migration and constraint integration tests |
| 2 — Identity and permissions | Protect customer data and administration before CRUD | Better Auth registration/login/logout, verification/reset, customer profile/addresses, one-time admin provisioning, permission services, login logs and rate limits | Browser login/recovery flows with test mailbox; unauthorized/forbidden API tests; cross-customer ownership denial; expired/revoked sessions; no public role escalation |
| 3 — Catalogue and inventory administration | Provide reliable saleable products and stock records | Product/variant/category/brand CRUD, image uploads, publish/archive, stock adjustment service, movement history and alerts; CSV/Excel preview and idempotent imports | Duplicate SKU rejection; category-cycle checks; upload validation; publish requirements; every stock update reconciles to movements; import preview/apply/rollback boundaries |
| 4 — Content and storefront | Match the reference with real configurable content | Responsive shell, mega menu, banner slider, category/brand/age shopping, product collections, recent views, moderated reviews/testimonials, newsletter and footer; admin content/banner controls | Desktop/tablet/mobile checks; keyboard navigation; reduced motion; admin changes reflected publicly; empty states; real newsletter submission and unsubscribe path |
| 5 — Product discovery | Enable browsing and informed purchases | Listing/grid/list views, all requested filters/sorts, paginated search with suggestions and SKU support, product gallery/zoom/variants/specifications, PIN checker, related products and metadata | Query/filter/sort tests; no-result recommendations; accessible gallery; metadata/structured-data checks; invalid/unserviceable PIN feedback |
| 6 — Wishlist, cart and promotions | Make shopping state and totals authoritative | Persisted wishlist, guest/account cart merge, save for later, quantity/stock checks, coupon and promotion services with limits/restrictions | Decimal rounding; cart merge quantities; expired/restricted coupons; concurrent usage limits; sold-out variant handling; ownership checks |
| 7 — Checkout and payments | Create orders and collect money safely | Multi-step guest/configured customer checkout, saved addresses, shipping/tax calculations, reservations, Razorpay server order creation and verification, idempotent webhooks, COD and confirmation | Real Razorpay test-mode round trip once configured; invalid signature rejection; duplicate/out-of-order webhook tests; simultaneous purchase of last unit; expired reservations; delayed capture; retry recovery; no client-only paid status |
| 8 — Fulfillment and after-sales | Complete customer and store order operations | Order queues/detail/history, permitted lifecycle actions, packing/shipping adapters, tracking, cancellation, return requests, partial refunds, PDF invoices and transactional messages | Role/ownership tests; single stock reversal; partial shipment/refund accounting; provider failure/retry; genuine shipment state; invoice snapshot consistency |
| 9 — Reports and remaining administration | Give store operators accurate commerce oversight | Date-filtered dashboard, sales/revenue/status charts, customers, payments, coupon analytics, exports, roles and settings | Metrics derived from database fixtures and verified calculations; zero-state dashboard; IST date boundaries; refund/discount/tax separation; permission-filtered export and CSV formula injection protection |
| 10 — Release preparation | Establish deployment readiness with evidence | SEO/sitemap/robots/canonicals/OG, performance/accessibility checks, monitoring, backup/restore, worker deployment, environment/migration/install/deploy guides and final test report | Full end-to-end suite on staging; production build; payment test evidence; restore rehearsal; operational runbook; live integrations configured before live enablement |

## Coverage details

- Storefront collections include best sellers, new arrivals, trending, recommended and offers. Derive rankings from actual qualifying data or label administrator-curated selections accurately. New stores show appropriate empty states.
- Product filters include category, brand, price, age, relevant gender, color, size, rating, availability and discount. Sorts include popularity, both price directions, newest, rating and discount.
- Product detail includes SKU, stock, age, specifications, variants, reviews, frequently bought together, delivery estimate only when supported, and quantity-aware Add to Cart/Buy Now.
- Admin modules include products, categories, brands, inventory, orders, shipping, customers, payments/refunds, coupons, promotions, banners, review moderation, content, reports, users/permissions and store settings.
- Content includes About, Contact, FAQ, Privacy, Terms, Shipping, Returns/Refunds and Cancellation. Business policies and tax configuration require owner-approved content before publication; do not invent legal or commercial commitments.
- Phone OTP is conditional on a configured supported provider. Transactional email and newsletter delivery require a verified sender. App-download and store-location links require real destinations.

## Critical acceptance scenarios

1. Two customers attempt to purchase the last unit concurrently: at most one valid reservation succeeds; stock and movement balances remain consistent.
2. A browser changes price, discount, tax or quantity payloads: the server recalculates totals and rejects invalid quantity/stock.
3. Payment callbacks and webhooks repeat or arrive out of order: one payment capture, one stock deduction and one confirmation event result.
4. An online payment is captured after reservation expiry: reconciliation resolves stock or refund explicitly; fulfillment never proceeds on nonexistent stock.
5. A refund request retries after a provider timeout: reconcile the original attempt; never refund twice or exceed captured funds.
6. An unauthorized role calls an admin endpoint directly: server denies it, regardless of visible navigation.
7. A customer guesses another order/address ID: no personal data or mutation is permitted.
8. An administrator edits or archives a purchased product: historical order, tax and invoice snapshots stay unchanged.
9. A limited-use coupon is submitted concurrently: reservations/redemptions cannot exceed limits; expired checkouts release capacity once.
10. A dashboard has no orders: show genuine zeros and empty charts. Multiple payment attempts must not inflate order revenue.
11. An import has missing price/stock or duplicate SKUs: preview flags issues and prevents accidental publication or duplicate import.
12. A 360px viewport and keyboard-only navigation can complete browsing, cart and checkout without hidden controls or horizontal page overflow.

## Verification status

Completed: workspace/attachment inspection, dependency installation, Prisma schema validation/client generation, migrations, safe bootstrap, environment/money unit tests, and isolated PostgreSQL constraint/concurrency tests. See [the current verification report](testing-report.md) for exact results and build status.

Later-phase validation remains outstanding: registration/login, admin authorization, CRUD interfaces, shopping and checkout workflows, payment sandbox verification, storefront accessibility/performance and deployment operations. Foundation checks do not establish production readiness for those features.

## Inputs and external dependencies

| Needed input | First dependent phase | Work possible beforehand |
| --- | --- | --- |
| Standalone official logo and approved media | Branded storefront completion | Foundation, schema, auth, layout tokens |
| Confirmation of approved catalogue source; verified prices/SKUs/stock | Production import and publication | Catalogue schema, import preview and development-only fixtures |
| PostgreSQL database connection | Migration/integration execution | Schema authoring and application scaffold; local isolated test database setup |
| Razorpay credentials and reachable test webhook | End-to-end payment provider verification | Server adapters, validation, recorded test fixtures and concurrency tests |
| Cloudinary and verified email sender | Real asset upload and transactional delivery | Adapter implementation and isolated automated tests |
| Courier and optional SMS provider | Live tracking and OTP | Manual shipment recording and email/password authentication |
| Business/GST/shipping/returns configuration | Production checkout and policy publication | Configurable settings and calculations using explicitly labeled test rules |
| Deployment target and domain | Staging and live rollout | Build and deployment documentation |

Provide credentials through environment files or deployment secret storage. Keep `.env*` ignored except a safe `.env.example`. Release is contingent on successful tests and configured real services; implementation of independent modules does not require repeated approval.
