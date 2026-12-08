import Image from "next/image";

/** A product screenshot (stored in /public/screenshots) in a light browser frame. */
export function Screenshot({
  src,
  alt,
  width,
  height,
  priority = false,
}: {
  src: string;
  alt: string;
  width: number;
  height: number;
  priority?: boolean;
}) {
  return (
    <figure className="overflow-hidden rounded-xl border border-hairline bg-white shadow-[0_0_0_1px_var(--color-hairline),0_30px_80px_-30px_hsla(214,60%,25%,0.35)]">
      <div aria-hidden="true" className="flex h-8 items-center gap-1.5 border-b border-hairline bg-slate-50 px-3">
        <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
        <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
        <span className="h-2.5 w-2.5 rounded-full bg-slate-300" />
      </div>
      <Image src={src} alt={alt} width={width} height={height} priority={priority} sizes="(min-width: 1152px) 1104px, 100vw" className="h-auto w-full" />
    </figure>
  );
}
