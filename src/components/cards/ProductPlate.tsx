import { cn } from "../../lib/utils";

interface ProductPlateProps {
  readonly name: string;
  /** A real screenshot or logo. Empty means none was provided, so the plate is set in type instead of showing a made-up interface. */
  readonly image?: string;
  readonly className?: string;
}

/** The picture area of a product or project card. The name is hidden from assistive technology because the card heading says it. */
export default function ProductPlate({ name, image, className }: ProductPlateProps) {
  return (
    <div
      className={cn(
        "relative isolate aspect-[16/10] overflow-hidden rounded-2xl border border-white/10 bg-surface transition-colors duration-300",
        className,
      )}
    >
      {image ? (
        <img src={image} alt="" loading="lazy" decoding="async" className="size-full object-cover" />
      ) : (
        <>
          <div
            aria-hidden="true"
            className="plate-grid absolute inset-0 opacity-70 transition-opacity duration-500 group-hover:opacity-100 motion-reduce:transition-none"
          />
          <p
            aria-hidden="true"
            className="absolute inset-x-6 bottom-5 font-heading text-[clamp(1.75rem,3.6vw,2.6rem)] font-extrabold leading-none tracking-[-0.04em] text-white/90"
          >
            {name}
          </p>
        </>
      )}
    </div>
  );
}
