# Storefront design delivery

Implemented on 27 December 2026 following the request to prioritize the complete customer shopping interface.

## Pages

Homepage; all categories; searchable/filterable/sortable catalogue with grid/list views; individual product details with zoom and options; wishlist; cart; guest address and checkout review; guest profile; saved address; orders empty state; help/FAQ; about; contact; order tracking preview; shipping, returns and privacy/terms information.

The local development URL is http://127.0.0.1:3001 when the existing server is running. Start with `npm run dev -- --hostname 127.0.0.1 --port 3001` otherwise.

## Header reference update

The header now places the logo and delivery location in the first row, then search, language/currency selectors, coloured cart/bookmark/bell actions and dark Vendor Login, Track Your Order and Login buttons in the second row. Mobile rearranges these controls without horizontal scrolling.

English/Hindi preferences translate navigation labels and persist locally; product details remain in English, as explained in the selector. INR is the supported display currency. The bell shows the current New Year collection announcement and an orders link. Counts come from the local cart/wishlist. Vendor Login opens the existing administrator sign-in; customer Login opens the existing OTP dialog. Location selection retains the existing PIN-format-only preview behavior.

## Homepage banner update

The storefront containers use the available screen width with small responsive gutters. Six original campaign scenes were generated with the built-in image_gen tool: Happy New Year 2027, winter fashion, learning toys, baby essentials, ride-ons and birthday gifting. Assets are in `public/images/campaigns/`; exact prompts and filenames are in [the campaign artwork notes](campaign-banner-prompts.md).

The main carousel has six designs and each side carousel has four. Main, playtime and essentials slots rotate every 5.5, 6.5 and 7.5 seconds. Full photographic backgrounds, readable HTML headlines, theme colours and category links change together. Next Image serves responsive optimized images. Controls include dots, previous/next and pause/resume; interaction, hidden tabs and reduced motion suspend automatic rotation. Mobile uses a tall main composition followed by two wide side banners. The removed gift strip and story section remain removed.

## Interaction behavior

- Category tiles, age collections, banners, navigation and product links route to relevant pages.
- Search offers product suggestions and a results page. Catalogue filters include category, age, price, collection and sample rating; sorts include popularity, newest, both price directions, rating and discount.
- Product option selection, quantity controls, image zoom, information tabs and PIN-format validation work.
- Cart, wishlist, recently viewed products, a guest address and preview coupon are stored in this browser. Storage is validated and gracefully falls back to in-memory state if unavailable.
- The local preview coupon LITTLE10 applies 10% off up to ₹500 using integer-paise calculations. Delivery illustrations are ₹49 below ₹999 and free at/above that amount. Tax is explicitly not calculated in this preview.
- Guest address forms validate Indian PIN/mobile formats and required fields, save locally, and support removal. Checkout ends at a clear review/payment-unavailable state. It creates no order or payment.
- Mobile has a bottom navigation bar, native menu dialog and keyboard-trapped filter panel. Carousel controls, cards, forms and navigation were exercised in browser tests.

## Honest preview boundary

The 325 demo products are development-only, with 25 in each of 13 categories and 100 in the homepage discovery collection. `npm run catalog:demo` inserts marked `isDemo` records into the local database, preserving existing records and creating no physical stock. Production queries exclude demo records and the static fallback is empty. The deployed UI can still render its shell, category artwork, helpful empty states and information pages.

Sample prices, ratings, brands, specifications and artwork are explicitly marked as design examples. No customer review text, fabricated sales totals or fake payment confirmations were added. The production storefront remains noindex until verified catalogue and real store services are connected.

The supplied standalone logo is used unchanged. The administrator portal manages database records. Customer login uses a local development OTP adapter: mobile number and name, automatic code display/autofill, explicit verification, persistent cookie session and logout. Codes expire in five minutes and have attempt/resend limits. Real SMS, approved commercial policies, server cart, payment and shipping integrations remain unfinished.

## Generated artwork

Both assets were generated using the built-in image_gen tool through the imagegen skill. They are local, original illustrative artwork for this development preview, not photographs of verified inventory. The source files were copied unchanged into the project:

- `public/images/hero-kids.png`: homepage and about-page campaign artwork.
- `public/images/product-atlas.png`: a single 4×3 product contact sheet, displayed through CSS background positioning for cards, category tiles and banners.

Hero prompt:

> Use case: ads-marketing. Asset type: wide ecommerce homepage hero background image for Indian kids toy and baby boutique, 2:1 landscape. Photorealistic premium joyful studio campaign photography. Two happy Indian children about 5 and 7 years old, a boy in a royal blue sweatshirt and a girl in a pastel pink cardigan, seated playfully with a large cuddly tan teddy bear, bright rainbow stacking rings, colorful blocks and a red toy jeep. Children and toys grouped in RIGHT HALF of image, their complete heads and torsos visible, toys in foreground. LEFT HALF empty soft pale lavender background to allow HTML headline overlay, absolutely NO typography, letters, logos, badges or watermark anywhere. Background seamless very light lavender with a subtle warm pink glow at right, pastel soft shapes low in corners, soft beautiful natural studio lighting, high detail, genuine candid smiles, airy professional toy store campaign. No excessive confetti, clean premium editorial composition, safe age appropriate ordinary clothes. Banner upper edges and lower edges keep generous safety margin.

Product atlas prompt:

> Use case: product-mockup. Asset type: a single ecommerce product contact sheet atlas, 4 columns and 3 rows, exactly 12 equal square cells, total image 4:3 landscape. Each cell has pure white background and one centered complete product, generous 15% white margin around each product, no lines between cells, no text, no letters, no watermarks, no brand logos. Premium high detail studio photography with subtle natural grounding shadows, bright delightful colors. Exact cell positions reading left to right top to bottom: row 1: a soft honey beige teddy bear with cream muzzle and small brown ribbon; a bright red child-size battery ride-on jeep; a multicolored classic rainbow stacking ring toy; a pastel blue baby walker with yellow activity tray. Row 2: a stylish red remote control sports toy car with small black remote beside it; a doll wearing an elaborate pink princess dress; a colourful set of chunky building blocks arranged in a little castle; a yellow and mint three-wheel child's scooter. Row 3: a pair of ivory baby feeding bottles and small yellow rubber duck; a small pink children's backpack with bunny ears; a folded sage green baby sleepsuit and tiny matching socks; a flat wooden educational alphabet puzzle with colorful pieces. Products should look physically realistic and convincingly photographed, consistent studio lighting, front three-quarter view except appropriate flat-lay for clothing and puzzle. No people, no UI, no price tags. This entire image is a single product atlas for a local design preview, use precise 4x3 equal-cell composition.

## Verification

Desktop (1440px) and mobile (390px) browser flows cover homepage/carousel/menu, category/search/filter/sort/load-more, wishlist persistence, cart quantity/discount/save-for-later, product options/zoom/specifications, address review, account and information-page navigation. Additional layout checks cover 320, 390, 768, 1024 and 1440px.

Run `npm run test:e2e` for the browser suite. Install its matching browser once with `npx playwright install chromium --only-shell`. The suite uses synthetic local data, starts/reuses the development server and never places an order. Generated reports and screenshots are ignored by Git and ESLint.

## Photo category navigation — 27 December 2026

Replaced the text-only category links beneath the header with a full-width photo category rail using all 13 catalogue categories and their existing artwork. A compact utility row retains All categories, Offers and New arrivals. The category dropdown has larger images, readable labels, chevrons and a bounded scrolling panel; it closes on Escape, outside click, focus leaving the menu or link selection. Desktop rail arrows and mobile touch scrolling expose the remaining categories, with a persistent See all link to /categories. Links use the current catalogue slugs and preserve existing product filtering.

## Homepage category cards — 27 December 2026

Shop by Category now uses a light grey background, rounded white cards, larger artwork and complete labels for all 13 categories. Responsive columns are 7/5/4/3/2. See all opens /categories. The header category utility row and preview strip were removed as requested; the photo navigation rail remains.

## Compact product cards — 27 December 2026

Product cards now use neutral image panels, share and bookmark controls, compact titles, bold prices, green discount chips and black cart buttons. Demo disclosure is consolidated into one short line. Discounts only display when positive. Share uses the native share sheet or copies the product URL with feedback; cancelling does not show an error. Home grids use six desktop columns, adapting to four, three and two; featured/new/recent collections can show six products and the discovery grid retains 100.

## Homepage collections of twenty — 28 December 2026

Removed the old discovery heading/category filter chips, tabbed featured row and separate six-item new-arrival row. The homepage now has five collections: New Arrivals, Trending Now, Toys & Playtime, Budget Buys Under ₹1,000, and Learning & Education. Each has relevant shopping keyword copy and a See all link. The current 325-product catalogue produces 20 unique items per group, 100 distinct products overall. Category interleaving keeps each group varied, specific learning/playtime/budget constraints are enforced, and smaller catalogues do not fabricate or duplicate products. Layout is five columns on desktop and two on phones. Collection URLs filter the listing across appropriate categories with a removable active-filter chip.

## Product share popup — 28 December 2026

Product share buttons now open a single shared Share with Friends dialog with the selected product URL, Copy link and six social icons. Facebook, X, WhatsApp, Telegram and LinkedIn links open their share composer in a separate tab; the user completes sharing there. Instagram copies the link and provides an explicit Open Instagram link with paste instructions. Clipboard failure selects the URL for manual copying. The native dialog traps focus, closes with Escape/backdrop/close button, locks background scrolling and restores focus to the opener. Desktop has six social options in a row; phones use two rows of three.

Implementation references: [Telegram sharing widget](https://core.telegram.org/widgets/share), [WhatsApp click to chat](https://faq.whatsapp.com/5913398998672934/?locale=en_US), [X Publish](https://publish.x.com/).

## Customer profile menu — 28 December 2026

The signed-in header now opens a dark account dropdown with the customer name, saved customer email or mobile fallback, Profile link and red Logout action. The menu closes on Escape, outside click or focus leaving; logout has pending/error feedback, ends the server session and returns to the homepage. The /account page now shows Personal information (name, verified mobile, optional email) and a Delivery addresses link instead of a guest address form on the profile tab. Address editing remains on /account/addresses. Only customer.email is exposed; synthetic authentication email addresses are not displayed.

## Product detail and customer reviews

Product pages use a responsive gallery/details/purchase-panel layout, real image thumbnails where available, a full-image dialog, shared product sharing popup, wishlist, option selection, quantity and cart actions. The lower card contains accessible Description, Details, FAQs and Reviews tabs. Similar products prioritize the same category. Checkout remains a preview; delivery/payment claims are not fabricated.

`/api/products/[id]/reviews` reads published products and approved reviews, returns aggregate ratings and ten reviews per page, and exposes the current customer's review only to their authenticated session. Posting requires an active, phone-verified customer session and a trusted origin, validates 1–5 stars and 10–2,000 characters, and rate limits writes. New reviews publish immediately; one review per customer/product is enforced by the database. Customers can update their approved review, while pending/hidden/rejected reviews cannot be overridden. Names, dates and text are public; contact details are not returned and login alone does not earn a verified-buyer badge. Catalogue card ratings use actual approved review aggregates when connected to the database.

## Photographic-style catalogue imagery

At the user's request, created 325 AI-generated product illustrations using the built-in image_gen tool, packaged as thirteen 5 × 5 category atlases. Product names now map to individual compositions instead of repeating one category image across every product. Category navigation, category cards, listing artwork, product detail/gallery/full view, search, cart, wishlist, home accents and admin demo thumbnails use the same mapping. User-uploaded images retain priority. The product cards and detail pages disclose AI-generated imagery; these are not verified inventory photographs. The official logo and existing campaigns are preserved. Source PNGs are in `public/images/catalogue/`, prompts and ordering in `output/imagegen/catalogue/`. Tests were not run, following the user's instruction.

## Deployment performance update

- Storefront product atlases, six campaign images and the logo use committed WebP delivery copies. The 20 source PNGs total 41,824,055 bytes; the WebP copies total 3,319,256 bytes (92% smaller). Full image dimensions and original PNG files are preserved. This is an asset-size comparison, not an end-user speed benchmark.
- `node scripts/optimize-store-images.mjs` regenerates content-hashed delivery assets and their URL manifest using Next.js's pinned Sharp dependency. Small 64px favicon and 180px Apple touch PNGs avoid downloading the full logo for browser icons. Hashed assets receive one-year immutable caching.
- The shared catalogue provider reuses the bundled catalogue already in the client code instead of serializing all 325 products again in every page response. Published database records still pass through normally.
- Deployments without a database can prerender public pages. Database-backed stores explicitly render per request, preserving current products and private customer sessions.
- Product card links avoid bulk route prefetches across 100 homepage cards. Route loading UI keeps navigation responsive; login, OTP and logout requests have a 15-second timeout with a retry message rather than an indefinite wait.
- Production SMS registration remains dependent on an SMS integration; this performance update does not enable or simulate it.
- Automated tests were not run, following the user's instruction. The existing production HTTP checks now expect the optimized image paths.
