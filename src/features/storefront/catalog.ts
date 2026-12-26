import { expandDemoCatalog } from "./demo-catalog";
import { generatedCategoryImages, generatedProductImage } from "./generated-product-images";
export type Product = {
  id: string;
  slug: string;
  name: string;
  category: string;
  brand: string;
  price: number;
  mrp: number;
  image: number;
  imageUrl?: string;
  images?: { url: string; alt: string }[];
  stock?: number;
  live?: boolean;
  demo?: boolean;
  age: string;
  ageGroup: string;
  rating: number;
  reviews: number;
  customerReviews?: boolean;
  badge?: string;
  color: string;
  description: string;
  details: string[];
  options: string[];
};

export type Category = {
  slug: string;
  name: string;
  image: number;
  imageUrl?: string;
  color: string;
  subtitle: string;
};
export const categories: Category[] = [
  {
    slug: "baby-products",
    name: "Baby Essentials",
    image: 8,
    color: "#e9f5ff",
    subtitle: "Little comforts, every day",
  },
  {
    slug: "kids-toys",
    name: "Soft Toys",
    image: 0,
    color: "#fff0df",
    subtitle: "Their first best friend",
  },
  {
    slug: "ride-on-toys",
    name: "Ride-On Toys",
    image: 1,
    color: "#e8f4ed",
    subtitle: "Big little adventures",
  },
  {
    slug: "vehicles",
    name: "Cars & Vehicles",
    image: 4,
    color: "#ffe9ec",
    subtitle: "Ready, set, zoom!",
  },
  {
    slug: "learning-educational-toys",
    name: "Learning & Play",
    image: 2,
    color: "#edeaff",
    subtitle: "Curiosity starts here",
  },
  {
    slug: "dolls",
    name: "Dolls & Playsets",
    image: 5,
    color: "#ffe7f2",
    subtitle: "A world of imagination",
  },
  {
    slug: "construction-toys",
    name: "Building Blocks",
    image: 6,
    color: "#fff5cf",
    subtitle: "Build something wonderful",
  },
  {
    slug: "outdoor-toys",
    name: "Outdoor Fun",
    image: 7,
    color: "#e6f6f4",
    subtitle: "More fresh-air moments",
  },
  {
    slug: "kids-fashion",
    name: "Kids Fashion",
    image: 10,
    color: "#eef3e4",
    subtitle: "Comfort for every adventure",
  },
  {
    slug: "accessories",
    name: "Accessories",
    image: 9,
    color: "#f4e9ff",
    subtitle: "Small things, big personality",
  },
  {
    slug: "games",
    name: "Games & Activities",
    image: -1,
    imageUrl: "/images/demo-board-game.svg",
    color: "#eef4ff",
    subtitle: "More ways to play together",
  },
  {
    slug: "baby-walkers",
    name: "Baby Walkers",
    image: 3,
    color: "#e7f8fb",
    subtitle: "Their first little adventures",
  },
  {
    slug: "baby-cradles-bassinets",
    name: "Cradles & Bassinets",
    image: -1,
    imageUrl: "/images/demo-cradle.svg",
    color: "#fff0e8",
    subtitle: "A cosy little corner",
  },
].map(category => ({ ...category, imageUrl: generatedCategoryImages[category.slug] || category.imageUrl }));

const demoProducts: Product[] = [
  {
    id: "teddy",
    slug: "cuddle-buddy-teddy-bear",
    name: "Cuddle Buddy Soft Teddy Bear",
    category: "kids-toys",
    brand: "Little Hugs",
    price: 799,
    mrp: 1099,
    image: 0,
    age: "3+ years",
    ageGroup: "3-5",
    rating: 4.8,
    reviews: 128,
    badge: "Bestseller",
    color: "Honey",
    description:
      "A soft little companion for big hugs and imaginative adventures. This sample teddy brings a warm, playful touch to the toy shelf.",
    details: [
      "Soft plush finish",
      "Seated teddy design",
      "Honey-coloured fabric",
      "Adult supervision recommended",
    ],
    options: ["Classic"],
  },
  {
    id: "jeep",
    slug: "little-explorer-ride-on-jeep",
    name: "Little Explorer Electric Ride-On Jeep",
    category: "ride-on-toys",
    brand: "Tiny Trails",
    price: 12999,
    mrp: 15999,
    image: 1,
    age: "3–6 years",
    ageGroup: "3-5",
    rating: 4.9,
    reviews: 86,
    badge: "Little favourite",
    color: "Red",
    description:
      "Big adventures begin with little wheels. A cheerful ride-on jeep concept for supervised outdoor play.",
    details: [
      "Child-sized ride-on design",
      "Red finish with black details",
      "Outdoor play concept",
      "Specifications pending catalogue approval",
    ],
    options: ["Red"],
  },
  {
    id: "stacker",
    slug: "rainbow-stacking-rings",
    name: "Rainbow Stacking Rings Activity Toy",
    category: "learning",
    brand: "Play & Grow",
    price: 449,
    mrp: 699,
    image: 2,
    age: "12+ months",
    ageGroup: "1-3",
    rating: 4.7,
    reviews: 214,
    badge: "Great value",
    color: "Rainbow",
    description:
      "A colourful introduction to stacking, sorting and discovering. Bright rings turn little everyday moments into playful exploration.",
    details: [
      "Colourful stacking activity",
      "Easy-to-grasp ring shapes",
      "Rainbow-inspired design",
      "Use with adult supervision",
    ],
    options: ["Rainbow"],
  },
  {
    id: "walker",
    slug: "happy-steps-baby-walker",
    name: "Happy Steps Baby Activity Walker",
    category: "baby-products",
    brand: "Little Steps",
    price: 2999,
    mrp: 3799,
    image: 3,
    age: "6–18 months",
    ageGroup: "0-1",
    rating: 4.6,
    reviews: 92,
    color: "Sky blue",
    description:
      "A bright baby activity walker concept with a playful tray. Suitability and safety specifications must be confirmed before purchase.",
    details: [
      "Sky blue and yellow design",
      "Activity tray concept",
      "Sample catalogue illustration",
      "Caregiver supervision essential",
    ],
    options: ["Sky blue"],
  },
  {
    id: "racer",
    slug: "turbo-racer-remote-control-car",
    name: "Turbo Racer Remote Control Sports Car",
    category: "vehicles",
    brand: "Zoom Club",
    price: 1499,
    mrp: 2199,
    image: 4,
    age: "6+ years",
    ageGroup: "5-8",
    rating: 4.8,
    reviews: 156,
    badge: "Trending",
    color: "Red",
    description:
      "For little racing fans with big imaginations. A sporty red toy car and controller make a delightful playtime pairing.",
    details: [
      "Sports car silhouette",
      "Handheld controller design",
      "Red body with black details",
      "Final features subject to verification",
    ],
    options: ["Red"],
  },
  {
    id: "doll",
    slug: "dreamland-princess-doll",
    name: "Dreamland Princess Doll & Dress",
    category: "dolls",
    brand: "Wonder Tales",
    price: 899,
    mrp: 1299,
    image: 5,
    age: "3+ years",
    ageGroup: "3-5",
    rating: 4.7,
    reviews: 104,
    color: "Pink",
    description:
      "A storybook companion ready for imaginative adventures. A beautiful pink dress makes every pretend-play day a little more magical.",
    details: [
      "Princess-inspired dress",
      "Storytelling and imaginative play",
      "Pink outfit",
      "Small parts; not for under 3s",
    ],
    options: ["Pink"],
  },
  {
    id: "blocks",
    slug: "creative-builders-block-set",
    name: "Creative Builders Colourful Block Set",
    category: "construction",
    brand: "Play & Grow",
    price: 599,
    mrp: 899,
    image: 6,
    age: "3+ years",
    ageGroup: "3-5",
    rating: 4.8,
    reviews: 267,
    badge: "Bestseller",
    color: "Multicolour",
    description:
      "A new creation with every play session. Colourful blocks invite little builders to imagine, stack and start all over again.",
    details: [
      "Bright building block concept",
      "Open-ended construction play",
      "Multicolour assortment",
      "Piece count pending verification",
    ],
    options: ["Multicolour"],
  },
  {
    id: "scooter",
    slug: "sunshine-three-wheel-scooter",
    name: "Sunshine Three-Wheel Kids Scooter",
    category: "outdoor",
    brand: "Tiny Trails",
    price: 2499,
    mrp: 3299,
    image: 7,
    age: "3–6 years",
    ageGroup: "3-5",
    rating: 4.6,
    reviews: 73,
    badge: "New arrival",
    color: "Mint",
    description:
      "A little sunshine for outdoor adventures. A playful mint and yellow scooter concept for supervised play.",
    details: [
      "Three-wheel design",
      "Mint and yellow colourway",
      "Outdoor play",
      "Helmet and protective gear recommended",
    ],
    options: ["Mint & yellow"],
  },
  {
    id: "bottles",
    slug: "little-comfort-feeding-set",
    name: "Little Comfort Baby Feeding Set",
    category: "baby-products",
    brand: "Little Steps",
    price: 649,
    mrp: 899,
    image: 8,
    age: "0–12 months",
    ageGroup: "0-1",
    rating: 4.7,
    reviews: 121,
    color: "Ivory",
    description:
      "A thoughtfully styled feeding-set concept for little daily routines. Materials and care instructions will be confirmed with the final catalogue.",
    details: [
      "Neutral ivory colourway",
      "Bottle set concept",
      "Sample image includes decorative duck",
      "Materials and capacities pending verification",
    ],
    options: ["Ivory"],
  },
  {
    id: "backpack",
    slug: "bunny-bestie-mini-backpack",
    name: "Bunny Bestie Mini Kids Backpack",
    category: "accessories",
    brand: "Happy Little",
    price: 749,
    mrp: 999,
    image: 9,
    age: "3–6 years",
    ageGroup: "3-5",
    rating: 4.8,
    reviews: 63,
    badge: "New arrival",
    color: "Pink",
    description:
      "A sweet little companion for nursery days and tiny adventures. Bunny ears add a cheerful touch to this mini backpack concept.",
    details: [
      "Bunny-ear detail",
      "Pink finish",
      "Mini backpack design",
      "Dimensions pending verification",
    ],
    options: ["Pink"],
  },
  {
    id: "sleepsuit",
    slug: "cloud-soft-baby-sleepsuit",
    name: "Cloud Soft Baby Sleepsuit & Socks",
    category: "fashion",
    brand: "Little Hugs",
    price: 899,
    mrp: 1199,
    image: 10,
    age: "0–12 months",
    ageGroup: "0-1",
    rating: 4.9,
    reviews: 85,
    color: "Sage",
    description:
      "A calm sage palette and cosy styling for little everyday moments. Final fabric composition and sizing will be confirmed in the approved catalogue.",
    details: [
      "Sage green outfit concept",
      "Matching socks shown",
      "Baby clothing design",
      "Fabric and sizing pending verification",
    ],
    options: ["0–3 months", "3–6 months", "6–12 months"],
  },
  {
    id: "puzzle",
    slug: "abc-discovery-wooden-puzzle",
    name: "ABC Discovery Wooden Learning Puzzle",
    category: "learning",
    brand: "Play & Grow",
    price: 549,
    mrp: 799,
    image: 11,
    age: "3+ years",
    ageGroup: "3-5",
    rating: 4.7,
    reviews: 198,
    color: "Multicolour",
    description:
      "A playful introduction to letters and shapes. A colourful alphabet puzzle concept for curious little learners.",
    details: [
      "Alphabet-themed learning activity",
      "Wood-look puzzle board",
      "Colourful letter pieces",
      "Small pieces; adult supervision required",
    ],
    options: ["Alphabet"],
  },
];

// Keep the bundled display catalogue available in both development and deployed builds.
// getStoreCatalog prefers published database products when available. These fallback
// items retain their demo labels and do not represent sellable stock.
export const expandedDemoProducts: Product[] = expandDemoCatalog(
  demoProducts,
  categories,
).map(product => ({ ...product, imageUrl: generatedProductImage(product.slug) || product.imageUrl }));
export const products: Product[] = expandedDemoProducts;
export const ages = [
  {
    id: "0-1",
    name: "0–12 months",
    caption: "Tiny beginnings",
    image: 8,
    color: "#fcecf0",
  },
  {
    id: "1-3",
    name: "1–3 years",
    caption: "Little explorers",
    image: 2,
    color: "#edf4ff",
  },
  {
    id: "3-5",
    name: "3–5 years",
    caption: "Big imaginations",
    image: 0,
    color: "#fff3df",
  },
  {
    id: "5-8",
    name: "5–8 years",
    caption: "Growing adventures",
    image: 4,
    color: "#eaf5eb",
  },
  {
    id: "8+",
    name: "8+ years",
    caption: "Endless possibilities",
    image: 6,
    color: "#f0eaff",
  },
];
export const formatPrice = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: Number.isInteger(value) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(value);
export const discount = (product: Product) =>
  Math.round((1 - product.price / product.mrp) * 100);
export const findProduct = (slug: string) =>
  products.find((p) => p.slug === slug);
