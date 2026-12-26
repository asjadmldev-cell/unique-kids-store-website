import Image from "next/image";
export function BrandLogo({
  className = "",
  priority = false,
}: {
  className?: string;
  priority?: boolean;
}) {
  return (
    <Image
      className={`official-logo ${className}`}
      src="/brand/unique-kids-zone.png"
      alt="Unique Kids Zone — Baby, Kids, Toys, Fashion & More"
      width={1536}
      height={1024}
      priority={priority}
      sizes="(max-width: 700px) 100px, 160px"
    />
  );
}
