// Reserved, non-intrusive ad placements. No ad network is integrated yet.
// Slots render nothing unless NEXT_PUBLIC_ADS_ENABLED=1, and are never used on
// story cards or exported images.

export function AdSlot({ id, className = "" }: { id: "landing-mid" | "landing-footer" | "loading"; className?: string }) {
  const enabled = process.env.NEXT_PUBLIC_ADS_ENABLED === "1";
  const placeholder = process.env.NEXT_PUBLIC_SHOW_AD_PLACEHOLDERS === "1";
  if (!enabled && !placeholder) return null;
  return (
    <aside
      aria-label="Advertisement"
      data-ad-slot={id}
      className={`mx-auto flex min-h-[90px] w-full max-w-[728px] items-center justify-center rounded-2xl ${placeholder && !enabled ? "border-2 border-dashed border-current/30 text-[12px] uppercase tracking-widest opacity-60" : ""} ${className}`}
    >
      {placeholder && !enabled ? `Ad slot · ${id}` : null}
    </aside>
  );
}
