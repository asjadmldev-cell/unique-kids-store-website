# Architecture and inspection

Implementation update: the foundation is now built and tested. The findings below preserve the initial inspection. Exact installed versions are in `package.json` and the lockfile; see [setup notes](setup.md) for compatibility adjustments and [test results](testing-report.md) for verification evidence. Storefront commerce and admin features remain later phases.

## Inspection findings — 26 December 2026

| Item | Observed state |
| --- | --- |
| Workspace | `/Users/asjadmac/Desktop/website unique`; empty before this planning phase |
| Existing application | No source files, package manifest, lockfile, repository, or project assets |
| Project instructions | No AGENTS.md found in inspected ancestor paths |
| Requirements | Read the supplied `Pasted text.txt` as the user's project request |
| Visual reference | Supplied `Unique Kids Zone Ecommerce Homepage.png` |
| Official logo | No standalone logo supplied in the workspace or attachment directory |
| Node / npm | Node 22.15.0; npm 10.9.2 |
| Git | 2.54.0 available; workspace not initialized |
| PostgreSQL | psql 18.7 available; `pg_isready` reported no response at `/tmp:5432` |
| Docker | Not found on PATH |
| Dependencies | None installed; public npm metadata read successfully with network permission |

The database readiness result does not rule out a separately configured remote or TCP database. No existing database was accessed or modified.

## Application boundaries

Use one Next.js App Router project containing two connected application surfaces: the public shop and private `/admin` portal. Separate layouts, navigation, and route guards keep their experiences distinct. A shared service layer owns commerce behavior and database writes.

```mermaid
flowchart TD
    Customer[Customer storefront] --> Next[Next.js server components and handlers]
    Staff[Private admin portal] --> Next
    Next --> Guard[Session, permission, ownership and input checks]
    Guard --> Commerce[Catalogue, cart, pricing, checkout and order services]
    Commerce --> DB[(PostgreSQL via Prisma)]
    Commerce --> Adapters[Payment, image, email and shipping adapters]
    DB --> Worker[Durable job and outbox worker]
    Worker --> Adapters
    Providers[Provider webhooks] --> Webhook[Verified, idempotent webhook handlers]
    Webhook --> Commerce
```

Public pages use server rendering for discovery and SEO. Interactive controls use focused client components. Client bundles never import database clients, credentials, or privileged services. API routes and Server Actions call the same validated services; neither is implicitly trusted.

The worker handles reservation expiry, transactional email, import jobs, reconciliation and retries. Start with a PostgreSQL outbox and job table plus a separate worker process; do not depend on an HTTP request remaining alive after responding. Deployment must support the worker or an authenticated scheduler invoking bounded job batches.

## Proposed dependency baseline

Registry metadata checked during inspection:

| Component | Proposed version | Compatibility finding |
| --- | --- | --- |
| Next.js | 16.5.3 | Requires Node >=20.9; React 19 is in its peer range |
| React / React DOM | 19.3.1, matching versions | React version verified; matching React DOM package to be checked during installation |
| Prisma / Prisma Client / PostgreSQL adapter | 7.10.1, matching versions | Prisma 7.10.1 supports the installed Node 22.15; client/adapter resolution to be validated during installation |
| Better Auth | 1.7.32 | Published peers include Next 16, React 19, Prisma 7 and pg 8 |
| PostgreSQL | 18 target | Local client available; server provisioning and Prisma integration still to be tested |
| TypeScript / Tailwind | Stable compatible releases at scaffold time | Exact patches not yet selected |
| Components and forms | shadcn/ui, Lucide, React Hook Form, Zod | Pin compatible releases during the relevant phase |
| Reports and integration | Recharts, ExcelJS, PDF renderer, Razorpay, Cloudinary, Resend | Resolve exact releases before implementation; optional SMTP adapter |
| Tests | Vitest and Playwright | Unit, PostgreSQL integration, and browser workflows |

Prisma's current registry default was 8.0.1, requiring a newer Node version than installed and outside Better Auth's declared Prisma peer range. Select Prisma 7.10.1 for this baseline. Do not install all dependencies with unqualified `latest` tags.

Better Auth is the proposed equivalent secure session solution allowed by the brief. Its documented Next.js integration and database adapter fit this architecture; the inspected Auth.js installation guide still installs the beta channel. Use library-managed password authentication, verification, recovery, and revocable database sessions, with application-specific role and ownership checks.

These checks establish a candidate baseline, not a tested installation. Phase 1 must produce exact dependency pins and a lockfile, resolve peers without force flags, and pass type checking, production build and integration tests. Recheck advisories and supported patches at installation and before release.

## Intended structure

```text
src/
  app/
    (shop)/                 # homepage, categories, products, cart, policies
    (customer)/account/     # profile, addresses, orders, wishlist
    (auth)/                 # login, registration, recovery
    checkout/
    admin/
      login/
      (protected)/          # dashboard and commerce administration
    api/
      auth/[...all]/
      search/
      checkout/
      webhooks/razorpay/
      admin/
    sitemap.ts
    robots.ts
  components/{ui,storefront,admin}/
  features/{catalog,cart,checkout,orders,content}/
  server/
    auth/
    permissions/
    services/
    repositories/
    integrations/{payments,images,email,shipping}/
    jobs/
  lib/                      # safe shared formatting and schemas
prisma/{schema.prisma,migrations/}
tests/{unit,integration,e2e}/
public/brand/
docs/
```

## Design interpretation

Preserve the reference's purple announcement bar, wide search header, category navigation, desktop category rail, large pastel hero, two promotional cards, service benefits, category tiles and product grid. Extend the same language to the requested lower homepage sections and commerce pages.

Use reusable spacing, typography, radius, color, and interaction tokens. Mobile uses a compact header, accessible category drawer, horizontally scrollable category tiles, fewer product columns and a clear cart entry. Hero controls are keyboard accessible and respect reduced motion. All sections come from CMS configuration, with approved product queries or curated selections.

Use the original official logo at its supplied aspect ratio once available. Do not trace, generate, crop out, or otherwise reconstruct it from the screenshot. Source product photography and banners independently with approved assets. Do not turn example ratings or testimonials into customer claims.

The screenshot's shipping threshold, returns promise, location link and app download link require corresponding approved settings or destinations. Unsupported links will not be exposed as functioning features.

## Trust and integration boundaries

- Check session, permission and resource ownership inside every protected read and write. `/admin` layout checks are supplementary.
- Public signup grants customer access only. Provision the initial administrator through a one-time operational command; no default admin password.
- Use secure HttpOnly session cookies, same-origin checks and library CSRF protections where applicable. Revoke sessions after sensitive account changes.
- Use shared durable rate limits for login, recovery, OTP, search and checkout. Never rely on process-local counters across production instances.
- Render validated structured content; sanitize any rich HTML. Validate upload size, actual file type, destination and ownership. Use signed image upload flows.
- Store secrets in deployment environment configuration. Admin settings expose integration status, not secret values.
- Keep customer information out of public caches, analytics payloads and ordinary logs. Record redacted audit events for privileged operations.
- Razorpay: create provider orders on the server; bind amount, currency and internal order identity; verify callbacks and signed raw-body webhooks with established SDK/runtime primitives. Deduplicate provider events. A browser success callback cannot mark an order paid.
- Use payment capture/verified provider state to finalize online payment. Keep COD collection separate from order confirmation.
- Shipping adapters report configured serviceability and recorded courier updates. No invented real-time tracking.
- Email, SMS OTP, payment and courier features expose their true availability. Development test adapters are explicit and cannot silently serve production checkout.
- Catalogue import from `uniquekidszone.com` is conditional on confirmation that it is the approved source. No import has been attempted.

## Configuration needed by later phases

Official standalone logo and approved artwork; approved catalogue source and inventory records; PostgreSQL connection; Razorpay test/live configuration and webhook secret; Cloudinary configuration; transactional sender configuration; optional SMS/courier provider; business address, GST details, tax rules and approved policies.

Do not send secrets in chat. Enter them into local environment files or deployment secrets when those integrations are implemented. Missing integrations do not prevent the foundational code and tests from being built.

## References checked

- [Next.js installation](https://nextjs.org/docs/app/getting-started/installation)
- [Prisma 7 system requirements](https://www.prisma.io/docs/orm/v7/reference/system-requirements)
- [shadcn/ui Next.js setup](https://ui.shadcn.com/docs/installation/next)
- [Better Auth installation](https://better-auth.com/docs/installation)
- [Better Auth Next.js integration](https://better-auth.com/docs/integrations/next)
- [Auth.js installation](https://authjs.dev/getting-started/installation)
- [Razorpay server integration](https://razorpay.com/docs/payments/server-integration/nodejs/integration-steps)

Exact package findings above came from public `npm view` metadata. Documentation and registry checks are not substitutes for executing the application test suite.
