# Store administrator portal

The official, user-supplied logo is used unchanged from `Unique Kids Zone Logo Poster.png`, at its original 3:2 aspect ratio. The same asset appears in the storefront header/footer, admin login and navigation.

## Local access

- Storefront: http://127.0.0.1:3001
- Admin: http://127.0.0.1:3001/admin
- Local credentials: `.local/admin-access.txt` (private, ignored by Git).
- Restart the private PostgreSQL cluster and provision an administrator if absent: `npm run admin:setup`.
- Start the site: `npm run dev -- --hostname 127.0.0.1 --port 3001`.

Use the exact 127.0.0.1 origin above for authentication. The setup command preserves existing users and passwords. It creates `.env` only when absent. The local cluster accepts connections through a private Unix socket; it has no TCP listener. No production credentials or commercial records are seeded. Change the initial password under Settings.

## Working features

- Better Auth password sign-in/sign-out, eight-hour server sessions, password changes, public sign-up disabled, database-backed atomic rate limiting and login history.
- Server-side permission checks for every admin read and mutation. Suspended accounts are denied. Changes to staff roles or status revoke their sessions. Users cannot remove their own access.
- Overview and reports use real product, customer, order and payment records. Captured-payment figures are gross captures, explicitly not net revenue.
- Product creation/editing, a default SKU, price/MRP validation, category assignment, image upload, draft/publish/archive and audit history.
- Published products and images appear in storefront search, listings, detail, wishlist and the local cart. The explicit local demo seed adds 325 marked demo records, 25 per category. Demo records have no physical stock and are excluded from production storefront queries.
- Category creation/editing, visibility and order. Enabled categories appear in storefront navigation.
- Inventory adjustments use the existing immutable ledger and transactional database balance trigger. Adjustments require a reason and an idempotency key; reserved stock cannot be removed.
- Orders expose items, contact/address, shipment tracking and history. The allowed fulfilment path is Confirmed → Processing → Packed → Shipped → Delivered. Shipping requires a courier and tracking number. Purchased prices stay unchanged.
- Customer and payment tables, searchable records, 25-row pagination and formula-safe CSV export of the displayed page.
- Coupon configuration, enabled homepage banners, store contact settings reflected in the footer, staff management with existing permission roles and immutable change history.
- Responsive sidebar/drawer, native modal forms, validation, loading/error/empty states and keyboard-accessible controls.

## Boundaries

Customer checkout still does not place orders or take payments. Coupon redemption, Razorpay capture/refunds, email recovery, production SMS authentication, courier APIs, invoice generation, bulk imports, advanced product variants, tax configuration and date-filtered financial reporting remain separate integrations. No administrative action pretends to perform a payment or send an email. Staff initial passwords must be shared privately by the owner.

Uploaded JPEG/PNG/WebP images are validated by decoded format and a 25-million-pixel limit, capped at 5 MB, assigned random filenames and saved in `.local/uploads`. These local files and PostgreSQL data must be backed up. Production deployment needs persistent media storage, HTTPS, production secrets and the pending commerce integrations before accepting orders.

## Verification

`npm run test:admin` creates its own temporary PostgreSQL cluster and separate Next.js build directory. It tests sign-in, unauthorized/forbidden access, category editing, product publication, public product/cart rendering and persistence, image upload, homepage banner display, staff access, stock bounds/idempotency, CSRF rejection, order fulfilment and responsive admin pages. It stops the test server/database and removes its data afterward; it never writes test products or orders to the application database.

The existing storefront browser suite, unit tests, TypeScript, ESLint and production HTTP smoke checks remain available. Hosted CI and live payment/courier systems have not been exercised.
