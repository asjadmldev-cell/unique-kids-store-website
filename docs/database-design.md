# Database design

This is the logical schema and invariant specification. Phase 1 implements 72 models in `prisma/schema.prisma` and two SQL migrations, verified against isolated PostgreSQL 18.7. Application services that enforce lifecycle, authorization, publishing, refund eligibility and cross-record business rules will arrive with their respective modules.

The stock ledger is implemented at the database layer: inserting an `InventoryMovement` applies its deltas; callers must not also increment `Inventory` directly. A deferred constraint rejects balances inconsistent with the movement sum. Movement, order-item, order-event, payment-event, audit-log and content-revision histories reject updates/deletes. Monetary and relationship constraints are listed explicitly in the second migration.

## Conventions

Use UUID primary keys for domain records, foreign keys, creation/update timestamps and UTC `timestamptz` columns. Render operational dates in Asia/Kolkata. Follow the authentication library's generated requirements for its own models and identifiers.

Store currency amounts as PostgreSQL `numeric(14,2)` and tax rates as `numeric(7,4)`, using decimal arithmetic throughout. Store currency explicitly, initially INR. Convert to integer paise only at payment boundaries after currency-aware rounding; never calculate totals with JavaScript floating-point arithmetic.

Use status enums, documented state transitions, stable slugs, and soft deletion on mutable catalogue records. Financial history and inventory movements are append-only; corrections create compensating records. Restrict deletion of referenced financial records. Apply personal-data retention/anonymization separately from record integrity.

## Identity and authorization

| Models | Relationships and constraints |
| --- | --- |
| User | Unique normalized email; status and verification fields; no client-controlled role assignment |
| AuthAccount, Session, Verification | Library-required account credentials, expiring sessions and verification/recovery records; unique provider/account keys and session tokens as required by adapter |
| Role, Permission | Unique role names and permission keys |
| UserRole, RolePermission | Composite unique joins; permissions such as `products.write`, `orders.fulfill`, `refunds.create`, `customers.read`, `settings.write` |
| Customer | Optional unique User relation, allowing guest customer records; account linking only after verified identity |
| Address | Customer foreign key, contact and delivery fields; no mutation of historical order address snapshots |
| LoginActivity, AuditLog | Actor, action, target, result, timestamp, request correlation and redacted changes; never passwords, tokens or raw provider secrets |

## Catalogue and stock

| Models | Relationships and constraints |
| --- | --- |
| Category | Unique slug, nullable parent FK, order, enabled flag, media and SEO fields; reject ancestry cycles |
| Brand | Unique slug, name, description and logo reference |
| Product | Unique slug; brand FK; title, descriptions, age range, status, SEO, source provenance; archive timestamp |
| ProductCategory | Unique product/category pair, supports multiple category placements |
| ProductImage | Product FK, optional variant FK, asset reference, alt text and sort position |
| ProductVariant | Product FK; globally unique SKU, optional unique barcode, MRP, selling price, currency, tax class, active flag; one default variant for products without options |
| ProductOption, OptionValue, VariantOptionValue | Normalized size/color/other selectable options; one value per option per variant and unique option combination per product |
| Inventory | Unique variant FK, on-hand and reserved quantities, low-stock threshold and concurrency version |
| InventoryMovement | Inventory/variant FK, on-hand delta, reserved delta, reason, actor, optional order/reservation FK, unique operation key; immutable |
| InventoryReservation | Variant, checkout/order association, quantity, expiry, status and unique operation key |
| TaxClass, TaxRate | Product tax classification and approved configurable rates with effective dates; order tax snapshots preserve past treatment |
| ImportBatch, ImportRow | Source URL/file checksum, mapping, validation errors, proposed changes, approval/apply status and source identity for deduplication |

Unknown catalogue prices and inventory remain unverified drafts, not assumed zero-cost or in-stock listings. Publish requires valid SKU, price, stock verification, category and required media. Product SKU search queries variants.

Constraints: quantities nonnegative; reserved <= onHand; prices >= 0; sellingPrice <= MRP unless an explicitly approved pricing policy permits otherwise. Stock changes must atomically create a movement and update balances. Restrict direct write access outside the stock service.

## Shopping and orders

| Models | Relationships and constraints |
| --- | --- |
| Cart | Customer/user or opaque guest session ownership; expiry and status |
| CartItem | Cart + variant unique; positive quantity; saved-for-later status |
| Wishlist, WishlistItem | Customer-owned list; unique wishlist/product pair |
| CheckoutSession | Owner, request idempotency key, expiry, pricing revision, address and shipping selection; links reservations and eventual order |
| Order | Unique public order number and checkout idempotency key; customer relation, contact/address snapshots, separate order/payment/fulfillment states and monetary breakdown |
| OrderItem | Order FK, optional retained product/variant links, immutable SKU/title/options/image/price/discount/tax/quantity snapshots |
| OrderEvent | Append-only lifecycle event, actor, reason and timestamp |
| Payment | Order FK; method, provider, unique provider payment ID, provider order ID, requested/captured amounts, currency and payment status; supports multiple attempts |
| PaymentEvent | Immutable transaction event, provider reference and redacted payload metadata |
| WebhookEvent | Unique provider/event ID, payload checksum, processing status, timestamps and retry/error metadata |
| Refund, RefundItem | Payment/order FK, unique operation/provider reference, amount, reason, status and allocation to original order items |
| ReturnRequest, ReturnItem | Order/customer ownership, reason, quantity, eligibility result and review/receipt status |
| Shipment, ShipmentItem, ShipmentEvent | Order FK, quantities, provider, tracking number, courier and recorded events; supports partial shipments |
| ShippingMethod, ShippingZone, ServiceablePincode | Configured charges, thresholds, COD availability, serviceability and adapter reference |
| Invoice | Unique invoice number, immutable order/tax snapshot and generated document reference |

Order snapshots must survive product editing, address editing and catalogue archival. Checkout recalculates current price, stock, shipping and eligible promotions server-side; stale client totals are rejected or refreshed for customer review.

## Promotions, content and operations

| Models | Relationships and constraints |
| --- | --- |
| Coupon | Unique normalized code; fixed/percentage type, value, minimum spend, cap, validity interval, global/customer limits and active flag |
| CouponProduct, CouponCategory | Explicit product/category eligibility joins |
| CouponUsage | Coupon, customer/verified identity and order/checkout relation; reservation, redemption and release states; unique coupon/order use |
| Promotion, PromotionProduct, PromotionCategory | Scheduled campaigns and scoped pricing rules; deterministic precedence and stacking policy |
| Review | Customer/product and optional purchased order item FK; score 1–5; moderation status; duplicate-review policy enforced |
| Banner | Desktop/mobile media, title, subtitle, CTA, validated destination, order, enabled status and start/end dates |
| HomepageSection, HomepageSectionItem | Typed section, position, visibility, schedule, query/curation settings and product/category/brand/banner references |
| ContentPage, ContentRevision | Unique slug, content, publication state, SEO and revision history for about/contact/FAQ/policies |
| NavigationItem | Menu location, parent, order, label and validated internal/external destination |
| Testimonial | Approved genuine quote, attribution, consent reference and publication state |
| NewsletterSubscription | Unique normalized email, consent timestamp, confirmation/unsubscribe state |
| RecentlyViewed | Customer/product unique pair and last viewed timestamp, bounded retention; anonymous history can remain on device |
| Notification | Recipient, type, payload, read/delivery state |
| StoreSetting | Unique key, validated typed value and update actor; no payment/email secret storage |
| OutboxEvent, BackgroundJob | Deduplication key, payload, attempts, schedule, lease and completion status |
| RateLimitBucket | Shared sensitive-endpoint counters and expiry, or equivalent managed rate-limit store |

Banner content and section selection are editable without deployments. Rich content uses a validated structured format. Reviews and testimonials are published only after moderation/approval; empty tables produce honest empty states.

## Transaction boundaries

1. **Reserve checkout:** validate identity/address/PIN, authoritative prices, serviceability and coupon rules. Lock affected inventory and usage records in deterministic order; reserve stock and coupon capacity atomically, with an expiry and idempotency key.
2. **Create payment attempt:** persist a pending internal order and immutable item totals before provider calls. Use a recoverable attempt state; reconcile ambiguous timeouts before creating another provider order. Do not hold database locks across network calls.
3. **Finalize online payment:** verify signature and authoritative provider identity, amount, currency and captured state. Under a transaction, deduplicate the event, record capture, consume reservations, decrement on-hand stock once, redeem coupon use and enqueue confirmation.
4. **COD:** after server validation, create a confirmed order and consume stock reservation; payment stays uncollected until an authenticated collection event.
5. **Expire or fail:** release reservations and coupon capacity once. A failed payment attempt does not cancel a different successful attempt. Late captured payments after expiry require reconciliation: reacquire available stock or initiate a recorded refund; never silently oversell.
6. **Cancel:** enforce eligible lifecycle transition and ownership/permission. Unfulfilled cancelled stock is reversed exactly once through a movement. Paid orders get a separately tracked refund request; cancellation does not imply money was returned.
7. **Return/refund:** validate quantities and remaining refundable amount against captured money and previous refunds. Restock only after the approved return inspection state; external refund success comes from verified provider state.
8. **Send notifications:** commit a unique outbox event with each business transaction, then retry delivery safely outside it.

Order lifecycle: `PENDING_PAYMENT -> CONFIRMED -> PROCESSING -> PACKED -> SHIPPED -> DELIVERED`, with policy-checked cancellation and a separate return lifecycle. Payment, refund and shipment states are separate so partial capture/refund/shipment remains representable. All transitions preserve events.

## Index and migration strategy

- Index foreign keys and frequently filtered composites: order(customerId, createdAt), order(status, createdAt), payment(status, createdAt), product(status, createdAt), review(productId, status), banner(enabled, startsAt, endsAt), inventoryReservation(status, expiresAt), backgroundJob(status, runAt).
- Use unique constraints for SKU, slug, provider event/payment IDs, coupon codes and idempotency keys. Use partial unique indexes where active-only uniqueness is required.
- Add PostgreSQL search indexes for product titles/descriptions and SKU prefix search after measuring query plans. Paginate listings and administrative exports.
- SQL migrations enforce check constraints, partial indexes and invariants that Prisma cannot express directly. Application validation supplements them.
- Bootstrap suggested roles, permissions and category taxonomy only. Synthetic products/orders belong to an explicit development/test seed that refuses production execution.
- Review generated migrations, test from an empty database and test upgrades against representative fixtures. Production uses migration deploy, not schema push. Backups and restore rehearsal precede live rollout.

## Reporting contract

Report gross merchandise value, discounts, refunded merchandise, tax, shipping, captured online funds, collected COD, refunded funds and net collections separately. Net collections are captured/collected funds minus completed refunds in the selected collection/refund time window. Do not count pending orders or uncollected COD as collected revenue.

Order-period sales and cash-period collections are separate views. Specify date basis, tax inclusion and cancellation treatment on each report. Never sum one-to-many joins directly across payments and items where they would multiply values; aggregate each relation first. Test partial refunds, multiple attempts, timezone boundaries and zero-data dashboards.
