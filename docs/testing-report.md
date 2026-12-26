# Foundation verification report

Date: 26 December 2026. Scope: Phase 1 only.

## Header controls update — 27 December 2026

- Implemented the reference-inspired two-row header and responsive mobile arrangement, with location, English/Hindi navigation preferences, INR selector, coloured cart/wishlist/update controls and login/tracking actions.
- Lint and TypeScript passed. Desktop/mobile header checks passed for PIN selection, preference persistence after reload, currency menu and Escape dismissal, store updates, customer login modal and account destinations, with no browser runtime errors.
- Screenshots inspected at 320, 390, 768, 1050, 1440 and 1920 pixels; no horizontal overflow.

## New Year and seasonal campaign artwork — 27 December 2026

- Created six original images with built-in image_gen: New Year 2027, winter fashion, learning toys, ride-ons, baby essentials and birthday gifting. All final assets are stored in `public/images/campaigns/`; prompts are recorded in `campaign-banner-prompts.md`.
- Replaced isolated product collages with full photographic campaign backgrounds, theme-specific colours, large editorial headlines and pill-shaped category links. Main carousel now has six slides; both side carousels retain four. Mobile compositions separate readable copy from the main image.
- Next Image serves responsive optimized images. All six main campaign images loaded successfully in desktop/mobile browser checks. Auto-rotation, all designs, pause/resume, reduced motion and category destinations passed.
- Lint and TypeScript passed. Screenshot checks at 320, 390, 768, 1440 and 1920 pixels found no horizontal overflow.

## Full-width homepage and rotating banners — 27 December 2026

- Removed the storefront container width cap and aligned header, homepage sections and footer with small responsive gutters.
- Added four designs to each of three independently rotating banner slots, with category destinations, dot navigation, previous/next and pause/resume controls. Artwork and copy change together. Hover/focus, hidden tabs and reduced motion suspend automatic rotation.
- Lint and TypeScript passed. All 12 browser scenarios passed across desktop and mobile, including automatic rotation of all three slots, manual access to all 12 designs, pause/resume, reduced-motion behavior and existing shopping flows.
- Inspected banner screenshots at 320, 390, 768, 1440 and 1920 pixels. No horizontal page overflow; at 1920px, the hero uses 1872px with 24px side gutters.

## Customer OTP and expanded catalogue — 27 December 2026

- The local database now has 325 explicitly marked demo products: 13 categories × 25. Browser checks verified the homepage's 100-product discovery grid and a 25-product category listing.
- Isolated customer checks passed: automatic six-digit OTP display/autofill, successful verification, database-backed session after reload, logout, incorrect/expired/consumed-code rejection, resend throttling, blocked raw phone-auth endpoint and denied customer access to admin APIs. Test customers lived only in the disposable database.
- Desktop and mobile login/success screenshots were reviewed. A four-pixel overflow from negative category-filter margins was corrected; all 100 discovery cards remain visible on mobile.
- Existing admin workflows and all 12 management pages at three widths passed before the customer checks, which were rerun independently while fixing browser-test navigation timing.
- All 10 storefront browser scenarios passed across desktop and mobile, including homepage category filtering, 100 visible discovery cards, 25-item category listings, search, sorting, cart/wishlist persistence and checkout review.
- Final lint, TypeScript, all 21 unit tests, production build and production HTTP checks passed. The HTTP check explicitly verified that the local OTP endpoint stays disabled in production even when its development flag is set.
- Local OTP does not send SMS and requires an explicit development flag plus a loopback application URL. Both localhost and 127.0.0.1 are supported at the configured port; production always disables local OTP.

## Admin and official-logo update — 27 December 2026

The official logo is now used unchanged in the storefront and administrator interface. Admin authentication, server permissions, catalogue/inventory operations, order fulfilment, staff access, banners and settings are implemented; the earlier phase notes below remain historical.

- `npm run check` passed: Prisma validation, zero-warning ESLint, TypeScript, all 21 unit tests and an optimized production build.
- `npm run test:admin` passed against a separate temporary PostgreSQL database: sign-in, unauthorized/forbidden access, category editing, product creation/publication, storefront/cart persistence, real image upload, homepage banner display, stock idempotency/conflicting-key/negative-stock rejection, staff permissions, invalid-origin rejection and the four-step order fulfilment flow.
- All 12 management pages passed overflow/error checks at 390, 768 and 1440 pixels; the mobile drawer was also checked. A table header’s hidden accessible label was initially escaping its scroll container; making that container positioned fixed the mobile overflow.
- Production HTTP checks passed, including the admin login redirect, unauthenticated API denial and 404 responses for `.env` and the private credentials file.
- The storefront regression run passed 9 of 10 scenarios immediately. One desktop cart navigation was interrupted by a development-server navigation; its isolated rerun passed. All 10 storefront scenarios therefore passed across desktop and mobile.
- A final local-browser check exposed an early login submission before hydration. Inputs and submit are now disabled until client readiness, and the form uses POST. Real local credential login then passed on desktop and mobile with no browser errors or horizontal overflow.
- The local administrator uses a generated password stored in an ignored, owner-readable file. Test products/orders were never written to the application database, and test image files were removed.
- Hosted CI, production deployment, real order placement, payment/refund integrations and courier/email providers remain untested or unimplemented as described in [admin portal notes](admin-portal.md).

## Storefront update — 27 December 2026

The user requested the complete customer-facing design next. The implementation now includes the homepage, catalogue, category and product pages, local cart/wishlist, guest checkout review, account screens and information pages. This does not complete the live commerce backend.

- 21 unit tests passed, including exact preview coupon paise, discount caps, delivery threshold and empty-cart calculations.
- All 10 Playwright browser scenarios passed across desktop and mobile: homepage/carousel/drawer, search/filter/sort/load-more, cart/wishlist persistence, quantity/coupon/save-for-later, detail zoom/options/tabs, guest address review, informational routes and empty states.
- Additional checks at 320, 390, 768, 1024 and 1440 pixels found no horizontal overflow on the homepage, catalogue, product detail or cart.
- Lint, TypeScript and the final production build passed.
- The dependency installation audit reported zero known vulnerabilities after adding Playwright.
- Browser tests exposed a blocked carousel hit area, which was fixed by placing controls above the copy. The mobile banner was rearranged so text does not overlap faces. The temporary npm cache created by this task was cleared after a storage failure during screenshots; no user files were removed.

See [storefront design notes](storefront-design.md) for routes, generated assets and exact prompts. Earlier database results below remain unchanged; no database models or migrations were modified for this design update.

## Verified

| Check | Result |
| --- | --- |
| Dependency installation | Exact versions and lockfile; npm 11.7.0 with strict peer resolution |
| Dependency audit after patches | Zero known vulnerabilities reported by npm |
| Prisma schema validation | Passed; 72 models, 18 enums |
| Prisma client generation | Passed |
| ESLint | Passed with zero warnings |
| TypeScript and Next route types | Passed |
| Unit tests | 17 passed |
| Isolated PostgreSQL tests | 18 passed on PostgreSQL 18.7 |
| Migration deployment | Two migrations applied to an empty database; second deploy had no pending migrations |
| Bootstrap seed | Applied twice; no duplicate roles/categories and no users, products or orders seeded |
| Production build | Passed using Next.js Webpack mode; static pages and dynamic health routes generated |
| Production HTTP smoke checks | Passed: home, noindex metadata, security headers, health, database-unavailable 503, robots and 404 routes |

## Meaningful coverage

- Exact decimal addition, integer paise conversion, invalid precision/negative input and overflow rejection.
- Missing database/auth configuration fails closed; invalid database scheme, partial integration groups, production HTTP and mismatched auth origin rejection; secret values excluded from validation errors.
- Unique SKUs; unknown draft prices remain null; invalid pricing and activation rejected; category cycles and cross-product image links rejected.
- Ledger-backed stock changes; repeated operation keys rejected; silent balance overwrites rejected at commit; nonzero opening balance without a movement rejected; movement history immutable.
- Two concurrent reservations of the last unit: one succeeds, one fails, balances remain correct. Overselling rolls back both movement and balance change.
- Purchased item prices survive catalogue edits; order/item snapshots cannot be rewritten; order status remains mutable for future lifecycle services.
- Duplicate provider events, capture amounts above payment amount, incorrect order-item totals, invalid coupon windows and percentage values rejected.

These tests verify foundation invariants, not a complete inventory reservation or payment workflow. Payment signature verification, coupon usage concurrency, refund processing and authorization services are not implemented yet.

## Environment findings

- Host npm 10.9.2 crashed during peer resolution. Using npm 11.7.0 completed strict installation without changing global npm.
- The restricted sandbox blocked PostgreSQL shared memory. Tests passed with permission to run the temporary local cluster; cleanup stopped and removed it.
- Turbopack's local CSS-worker port remained blocked on retry. Build and development scripts now select Next.js's supported Webpack mode; the production build passed.
- The HTTP smoke script started the built server on an ephemeral loopback port and stopped it afterward. No application server or test database is left running by these checks.

## Not yet verified

Customer registration/login, admin access controls, catalogue CRUD, storefront search, wishlist/cart, checkout, payment verification, fulfillment/refunds, real provider integrations, storefront accessibility/performance and live deployment remain later phases. No production database or customer data was accessed. Hosted CI has not run.

## Photo category navigation — 27 December 2026

- ESLint and TypeScript checks passed.
- Browser checks at 320, 390, 768, 1440 and 1920px: 13 rail items and 13 dropdown links, no horizontal page overflow, Escape closes dropdown.
- Baby Walkers dropdown link opened the matching catalogue with 25 products and dismissed the menu. See all opened /categories. No browser runtime errors. Desktop and mobile screenshots visually reviewed.

## Homepage category cards — 27 December 2026

Lint and typecheck passed. Browser checks at 320, 390, 768, 1440 and 1920px confirmed 13 category cards and no page or card overflow. Baby Walkers opened 25 matching products. No page errors. Desktop and mobile screenshots reviewed.

## Compact product cards — 27 December 2026

Lint/typecheck passed. Desktop and mobile wishlist/cart persistence, quantity and coupon regression tests passed (2). Browser layout checks at 320/390/768/1440/1920px confirmed 100 discovery cards with no page/card overflow; screenshots reviewed. Clipboard share fallback copied a product URL and displayed success. No runtime errors.

## Homepage collections of twenty — 28 December 2026

Lint and typecheck passed. Two focused unit tests cover 5×20 counts, unique products, category/price constraints and sparse catalogues. Six desktop/mobile homepage, search/category/sorting and wishlist/cart tests passed. Browser checks at 320/390/768/1440px verified 100 unique product links, removal of the old heading/filter strip and no page overflow. Learning and playtime See all links and clearing the collection filter passed. Desktop/mobile screenshots reviewed; no page errors.

## Product share popup — 28 December 2026

Lint and typecheck passed. Two desktop/mobile browser tests passed: selected product URL, copy success/error feedback, five external composer URLs, Instagram copy guidance, Escape/backdrop/close controls, restored focus, restored body scrolling and a second product with reset state. Screenshots reviewed and no browser runtime errors. External services were not posted to. A generated-cache disk-space failure interrupted the first run; generated Next dev cache was cleared and the local preview restarted successfully before the passing run.

## Customer profile menu — 28 December 2026

Lint/typecheck passed. Desktop and mobile tests passed using real local OTP customer sessions: login and reload persistence, identity/menu links, Profile page fields, Escape/outside dismissal, simulated logout failure with retry, actual successful sign-out and null server session after reload. No horizontal overflow or browser runtime errors; screenshots reviewed. A focus issue when disabling the logout button was fixed with aria-disabled plus the existing pending guard. Mobile rerun respected the normal OTP resend cooldown.

## Product detail and authenticated reviews

- Full lint and TypeScript checks passed.
- Desktop and mobile review tests passed: description/details/FAQs, full-image dialog and focus restoration, sharing, logged-out API rejection, local OTP login without leaving the product, rating validation, origin checks, failed-save feedback with draft retention, real database persistence after reload, update without duplicate reviews, aggregate counts/averages, hidden-review protection and logout gating. Test reviews were removed after each run.
- Existing product-to-checkout tests passed on desktop and mobile, including selected option and address review without creating an order.
- Desktop and mobile screenshots inspected; product layout, review summary/form and related products fit without horizontal overflow. The initial failure in the extended error-path test was a selector matching Next.js's route announcer as well as the form alert; the assertion now targets the product tab panel, and both final runs passed.
