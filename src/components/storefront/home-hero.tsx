"use client";

import Link from "next/link";
import Image from "next/image";
import { optimizedImageUrl } from "@/features/storefront/optimized-images";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Sparkles,
} from "lucide-react";
import "./home-hero.css";

type Campaign = {
  theme: string;
  eyebrow: string;
  title: string;
  accent: string;
  description: string;
  cta: string;
  href: string;
  image: string;
  label: string;
};
const collections: Campaign[] = [
  {
    theme: "new-year",
    eyebrow: "THE NEW YEAR COLLECTION",
    title: "Happy New Year",
    accent: "2027",
    description:
      "A whole new year of play, cuddles & unforgettable little moments.",
    cta: "Explore the collection",
    href: "/products",
    image: "new-year",
    label:
      "Gold balloons, beautifully wrapped gifts and a teddy bear for New Year",
  },
  {
    theme: "winter",
    eyebrow: "THE COSY SEASON",
    title: "Winter wonders.",
    accent: "Warm little hugs.",
    description:
      "Snuggly layers and cosy little favourites for their winter adventures.",
    cta: "Shop winter favourites",
    href: "/products?category=kids-fashion",
    image: "winter",
    label:
      "Children’s knitted winter clothes, tiny boots and a teddy bear in warm lantern light",
  },
  {
    theme: "playtime",
    eyebrow: "MAKE ROOM FOR IMAGINATION",
    title: "Little minds.",
    accent: "Wonderful worlds.",
    description:
      "Build, discover and dream a little bigger. Every great idea starts with play.",
    cta: "Discover learning toys",
    href: "/products?category=learning-educational-toys",
    image: "playtime",
    label:
      "Wooden toy castle, rainbow, train and abacus in a magical teal scene",
  },
  {
    theme: "adventure",
    eyebrow: "READY FOR THEIR NEXT ADVENTURE",
    title: "Little drivers.",
    accent: "Big adventures.",
    description:
      "Their first set of wheels. A whole world of happy little journeys.",
    cta: "Explore ride-on toys",
    href: "/products?category=ride-on-toys",
    image: "ride-on",
    label: "Red child-sized ride-on jeep in an adventure scene",
  },
  {
    theme: "baby",
    eyebrow: "LOVE, FROM THE VERY BEGINNING",
    title: "Tiny beginnings.",
    accent: "Beautiful moments.",
    description:
      "Gentle essentials, soft cuddles and thoughtful finds for your littlest love.",
    cta: "Shop baby essentials",
    href: "/products?category=baby-products",
    image: "baby",
    label: "Blush baby essentials gift basket with soft blankets and a bunny",
  },
  {
    theme: "birthday",
    eyebrow: "FOR THEIR BIG LITTLE DAY",
    title: "Wrapped in joy.",
    accent: "Made for smiles.",
    description:
      "Thoughtful gifts for birthdays, little milestones and just-because moments.",
    cta: "Find their happy gift",
    href: "/products?budget=1000",
    image: "birthday",
    label: "Pastel birthday gifts, balloons, teddy bear and soft doll",
  },
];
const playSlides = [
  {
    ...collections[1],
    title: "Winter",
    accent: "warmth.",
    cta: "Shop cosy styles",
  },
  {
    ...collections[3],
    title: "Adventure",
    accent: "starts here.",
    cta: "Shop ride-ons",
  },
  {
    ...collections[2],
    title: "Play today.",
    accent: "Dream big.",
    cta: "Explore learning",
  },
  {
    ...collections[0],
    title: "Hello, 2027.",
    accent: "Hello, joy!",
    cta: "Discover new joys",
  },
];
const littleSlides = [
  {
    ...collections[4],
    title: "Little essentials.",
    accent: "Lots of love.",
    cta: "Shop baby care",
  },
  {
    ...collections[5],
    title: "A little gift.",
    accent: "A big smile.",
    cta: "Find a happy gift",
  },
  {
    ...collections[1],
    title: "Cosy days.",
    accent: "Happy little ones.",
    cta: "Explore kids fashion",
  },
  {
    ...collections[2],
    title: "Small hands.",
    accent: "Big ideas.",
    cta: "Discover playtime",
  },
];

function useRotation(length: number, interval: number, paused: boolean) {
  const [index, setIndex] = useState(0);
  useEffect(() => {
    if (paused) return;
    const timer = window.setInterval(
      () => setIndex((current) => (current + 1) % length),
      interval,
    );
    return () => window.clearInterval(timer);
  }, [interval, length, paused]);
  return [index, setIndex] as const;
}

function SideCarousel({
  slides,
  label,
  interval,
  paused,
}: {
  slides: typeof playSlides;
  label: string;
  interval: number;
  paused: boolean;
}) {
  const [index, setIndex] = useRotation(slides.length, interval, paused);
  const slide = slides[index];
  return (
    <section
      className={`ukz-promo campaign-${slide.theme}`}
      aria-label={label}
      aria-roledescription="carousel"
      data-slide={index}
    >
      <Link
        className="ukz-promo-link ukz-banner-enter"
        key={index}
        href={slide.href}
      >
        <Image
          src={optimizedImageUrl(`/images/campaigns/${slide.image}-2027.png`)}
          alt={slide.label}
          fill
          sizes="(max-width: 600px) 100vw, (max-width: 850px) 50vw, 32vw"
          className="ukz-campaign-image"
        />
        <div className="ukz-campaign-shade" />
        <div className="ukz-promo-copy">
          <span>{slide.eyebrow}</span>
          <h2>
            {slide.title}
            <br />
            {slide.accent}
          </h2>
          <strong>
            {slide.cta}
            <ArrowRight size={15} />
          </strong>
        </div>
      </Link>
      <div className="ukz-promo-controls">
        <div className="ukz-carousel-dots">
          {slides.map((_, i) => (
            <button
              key={i}
              aria-label={`${label}: show banner ${i + 1}`}
              aria-pressed={index === i}
              onClick={() => setIndex(i)}
            />
          ))}
        </div>
        <span aria-hidden="true">
          0{index + 1} / 0{slides.length}
        </span>
      </div>
    </section>
  );
}

export function HomepageHero() {
  const [paused, setPaused] = useState(false);
  const [hovered, setHovered] = useState(false);
  const [focused, setFocused] = useState(false);
  const [hidden, setHidden] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);
  useEffect(() => {
    const query = window.matchMedia("(prefers-reduced-motion: reduce)");
    const motion = () => setReducedMotion(query.matches);
    const visibility = () => setHidden(document.hidden);
    motion();
    visibility();
    query.addEventListener("change", motion);
    document.addEventListener("visibilitychange", visibility);
    return () => {
      query.removeEventListener("change", motion);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);
  const stopped = paused || hovered || focused || hidden || reducedMotion;
  const [index, setIndex] = useRotation(collections.length, 5500, stopped);
  const slide = collections[index];
  return (
    <section
      className="container ukz-hero"
      aria-label="Featured collections"
      onMouseEnter={() => setHovered(true)}
      onMouseLeave={() => setHovered(false)}
      onFocusCapture={() => setFocused(true)}
      onBlurCapture={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) setFocused(false);
      }}
    >
      <div
        className={`ukz-hero-main campaign-${slide.theme}`}
        aria-roledescription="carousel"
        aria-label="Main collections"
        data-slide={index}
      >
        <div className="ukz-hero-scene ukz-banner-enter" key={index}>
          <div className="ukz-campaign-picture">
            <Image
              src={optimizedImageUrl(`/images/campaigns/${slide.image}-2027.png`)}
              alt={slide.label}
              fill
              sizes="(max-width: 850px) 100vw, 68vw"
              preload={index === 0}
              className="ukz-campaign-image"
            />
          </div>
          <div className="ukz-campaign-shade" />
          <div className="ukz-hero-copy">
            <span className="ukz-campaign-brand">UNIQUE KIDS ZONE</span>
            <span className="ukz-hero-eyebrow">
              <Sparkles size={14} />
              {slide.eyebrow}
            </span>
            <h1>
              {slide.title}
              <br />
              <em>{slide.accent}</em>
            </h1>
            <p>{slide.description}</p>
            <Link href={slide.href} className="primary-button">
              {slide.cta}
              <ArrowRight size={18} />
            </Link>
            <small>
              {slide.theme === "new-year"
                ? "New year. More little joys."
                : "Thoughtfully chosen for your little world."}
            </small>
          </div>
        </div>
        <div className="ukz-hero-controls">
          <div className="ukz-carousel-dots">
            {collections.map((_, i) => (
              <button
                key={i}
                aria-label={`Show collection ${i + 1}`}
                aria-pressed={index === i}
                onClick={() => setIndex(i)}
              />
            ))}
          </div>
          <span className="ukz-hero-counter" aria-hidden="true">
            0{index + 1}
            <i />0{collections.length}
          </span>
          <div className="ukz-carousel-arrows">
            <button
              aria-label={
                paused ? "Resume banner rotation" : "Pause banner rotation"
              }
              aria-pressed={paused}
              onClick={() => {
                if (paused) {
                  setHovered(false);
                  setFocused(false);
                }
                setPaused((value) => !value);
              }}
            >
              {paused ? <Play size={15} /> : <Pause size={15} />}
            </button>
            <button
              aria-label="Previous collection"
              onClick={() =>
                setIndex(
                  (value) =>
                    (value + collections.length - 1) % collections.length,
                )
              }
            >
              <ChevronLeft size={18} />
            </button>
            <button
              aria-label="Next collection"
              onClick={() =>
                setIndex((value) => (value + 1) % collections.length)
              }
            >
              <ChevronRight size={18} />
            </button>
          </div>
        </div>
      </div>
      <div className="ukz-hero-side">
        <SideCarousel
          slides={playSlides}
          label="Playtime collection"
          interval={6500}
          paused={stopped}
        />
        <SideCarousel
          slides={littleSlides}
          label="Little essentials collection"
          interval={7500}
          paused={stopped}
        />
      </div>
    </section>
  );
}
