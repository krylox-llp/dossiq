import Image from "next/image";

/** A product screenshot (stored in /public/screenshots) on a rounded card, with an optional caption. */
export function Screenshot({
  src,
  alt,
  width,
  height,
  caption,
  priority = false,
}: {
  src: string;
  alt: string;
  width: number;
  height: number;
  caption?: string;
  priority?: boolean;
}) {
  return (
    <figure>
      <div className="overflow-hidden rounded-xl border border-hairline bg-white shadow-[0_0_0_1px_var(--color-hairline),0_24px_60px_-20px_hsla(214,60%,25%,0.35)]">
        <Image src={src} alt={alt} width={width} height={height} priority={priority} quality={90} sizes="(min-width: 1152px) 760px, 100vw" className="h-auto w-full" />
      </div>
      {caption && <figcaption className="mt-3 text-center text-sm text-muted">{caption}</figcaption>}
    </figure>
  );
}
