# Installation, migrations and deployment

## Implemented scope

The foundation and customer storefront design preview are runnable. Local and production deployments show the bundled 325-product display catalogue when no database is configured or no published products are returned. Its images ship with the application. Published database products take precedence; database demo records remain excluded from production queries. The administrator portal and local OTP customer login are implemented with Better Auth and database sessions. Order placement and payment checkout remain unavailable. Local OTP requires `LOCAL_CUSTOMER_OTP="true"` and a loopback APP_URL in development; no SMS is sent. See [the storefront notes](storefront-design.md).

## Prerequisites and exact versions

Use Node 22.15.0 (`.nvmrc`) and npm 11.7.0 (`packageManager`). Exact application and tooling versions are in `package.json`; transitive resolution is committed in `package-lock.json`.

Key versions: Next 16.5.3, React/React DOM 19.3.1, Prisma/client/pg adapter 7.10.1, Better Auth 1.7.32, TypeScript 5.9.3, Tailwind 4.3.5, Vitest 4.1.12 and Vite 7.3.8.

ESLint remains at 9.39.5 because the current `eslint-plugin-react` peer range excludes ESLint 10. npm marks ESLint 9 deprecated; track upgrading the lint plugin/config together. This is a tooling maintenance limitation, not an application runtime dependency.

Two scoped overrides patch Prisma's development dependencies: `@prisma/config -> effect 3.22.1` and `prisma -> mysql2 3.27.0`. Prisma remains on the compatible 7.x line. Remove overrides when upstream adopts compatible patched versions, then repeat migration/build checks. The application itself uses PostgreSQL, not MySQL.

The initially selected Vitest 3 was replaced with patched Vitest 4 after the dependency audit. Install with strict peer resolution; do not use `--force` or `--legacy-peer-deps`.

## Fresh checkout

```sh
nvm use
npm exec --yes --package=npm@11.7.0 -- npm ci --strict-peer-deps
cp .env.example .env
npm run db:generate
npm run dev
```

If npm 11.7.0 is already installed, use `npm ci --strict-peer-deps` directly. No remote font downloads are needed for builds.

Development and build scripts select Next.js Webpack mode. Turbopack's CSS worker could not open its required port in this execution environment; the Webpack production build was verified successfully.

Keep credentials in `.env` locally and secret storage in deployed environments. The checked-in example contains empty secrets. Environment validation reports key names only, never supplied secret values. The design preview does not require integration secrets. Database-dependent code fails closed when configuration is missing.

## Database setup

Provision an empty PostgreSQL database for this project, with a migration owner and a distinct limited application login for production. Set `DATABASE_URL` to its connection string. Use TLS as required by the provider; never disable certificate verification to make a connection work.

Then run:

```sh
npm run db:validate
npm run db:deploy
npm run db:seed
```

The base `db:seed` creates role/permission definitions and disabled category taxonomy only. It never creates an administrator, customer, product, order, fake revenue, stock quantity, coupon or legal policy. Re-running it preserves existing role grants and category edits.

For later schema changes:

```sh
npm run db:migrate -- --name describe_the_change
npm run db:generate
npm run test:db
```

Use development databases only with `db:migrate`. Review generated SQL and maintain the SQL-only constraints and triggers. Never replace production migrations with `prisma db push` or run destructive resets against live data. Production changes use `db:deploy` with reviewed migrations and a backup/restore plan.

Money uses `numeric(14,2)`. Order subtotals exclude tax, and totals add the explicit tax and shipping snapshots after discounts. Product tax-inclusive retail pricing conversion belongs to the pricing service in its later phase. Avoid assumptions about live GST rates.

Stock writes insert movements. An AFTER INSERT trigger changes the balance atomically; a deferred consistency check prevents silent balance overwrites. Create inventory at zero, then add the opening movement. Do not insert a movement and separately increment stock in application code.

## Local verification

```sh
npm run check
npm run test:db
npm run test:http
npm audit --audit-level=high
```

`check` runs schema validation, lint, generated route types/TypeScript, unit tests and a production build.

After a build, `test:http` starts the production server on a temporary loopback port, verifies the home/404 pages, noindex metadata, security headers, liveness, unavailable-database response and robots rules, then shuts the server down. It overrides integration secrets with empty values for this test and never connects to your application database.

`test:db` needs `initdb`, `pg_ctl` and `createdb` on PATH. It initializes a temporary database owned by `ukz_test`, listens only on a Unix socket inside a private directory, rejects TCP authentication, applies migrations twice, seeds twice and runs integration tests. It stops and removes the cluster in a finally block. Integration tests refuse to run without the isolated-test marker and explicit test URL. Fixtures created by this test exist only in its disposable database. Separately, `npm run catalog:demo` explicitly populates labelled local storefront demo products.

On macOS/Homebrew the tools were available in `/opt/homebrew/bin`. On Linux add `pg_config --bindir` to PATH if necessary. Run as a normal user; PostgreSQL refuses initialization as root.

Restricted execution sandboxes can block PostgreSQL shared memory and local HTTP listeners. Permit those local operations when verifying; the tests do not require an externally accessible database or server.

## Foundation deployment

This is a deployment recipe for the prelaunch foundation, not a claim that the commerce platform is ready for release.

1. Select a Node host supporting the pinned runtime, PostgreSQL access and future background workers. No hosting account has been provisioned.
2. Install from the lockfile, generate the client and build with `npm run build`.
3. Set `APP_URL` to the HTTPS deployment origin. Configure the production database using deployment secrets. Leave unimplemented payment/image/email integration groups unset.
4. Apply reviewed migrations through a deployment job with the migration owner's connection. Bootstrap taxonomy/roles once as needed.
5. Start with `npm start`; the host can set `PORT`. Run with the restricted application database login, not a PostgreSQL superuser.
6. Check `/api/health` for process liveness and `/api/health/ready` for database/schema reachability. A missing database returns a generic 503 readiness response without leaking connection details.
7. Keep the prelaunch page and robots noindex/disallow behavior until real catalogue, policies, authentication and checkout pass their own acceptance tests.

Before commerce launch, still required: authorization and ownership enforcement, shared endpoint rate limiting, integration-specific CSP, verified email sender, payment test/live configuration and signed webhook endpoints, jobs/reconciliation, backups with restore rehearsal, privacy retention policy and full end-to-end staging tests.

## CI

`.github/workflows/ci.yml` defines schema/lint/types/unit/build, disposable PostgreSQL integration and dependency-audit checks. It is a local workflow file; no GitHub repository has been created or connected, so hosted CI has not run.
