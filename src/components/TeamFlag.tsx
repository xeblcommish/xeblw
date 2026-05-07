import { flagUrl } from "@/lib/countries";

export function TeamFlag({
  city,
  size = 28,
  className = "",
}: {
  city: string;
  size?: number;
  className?: string;
}) {
  return (
    <img
      src={flagUrl(city, 80)}
      alt={`${city} flag`}
      width={size}
      height={size}
      loading="lazy"
      className={
        "inline-block rounded-sm object-cover ring-1 ring-border/60 shrink-0 " +
        className
      }
      style={{ width: size, height: Math.round(size * 0.7) }}
    />
  );
}
