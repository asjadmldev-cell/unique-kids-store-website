# Unique Kids Zone product imagery

Created with the built-in image_gen tool at the user's request to generate the catalogue images. These are AI-generated photographic-style product illustrations, not photographs of verified stock. The store logo and existing campaign artwork remain unchanged.

The 325 product illustrations are stored in 13 category atlases, with 25 separate product compositions in each 5 × 5 sheet. The unchanged generated PNG files live in `public/images/catalogue/`. `products.json` records the precise row-major ordering. Each `*-prompt.txt` file records the generation prompt. The ride-on atlas has an additional localized edit to make the first jeep red, matching its existing catalogue option.

`src/features/storefront/generated-product-images.ts` maps each product slug to its own cell. `ProductArt` renders just that cell using background size and position, so catalogue cards, detail pages, thumbnails, full image view, cart, wishlist, search, category navigation and demo admin previews share the appropriate visual. No programmatic image editing or cropping is used. Uploaded product photographs retain priority over generated previews.

No automated tests, browser tests, build, lint or type checking were run for this update, as requested by the user.
