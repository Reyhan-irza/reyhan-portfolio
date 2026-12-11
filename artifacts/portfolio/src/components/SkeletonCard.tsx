/** Placeholder for one ruled list row while news or repositories load. */
export function SkeletonRow() {
  return (
    <li className="archive-row animate-pulse" aria-hidden="true">
      <span className="h-2.5 w-6 bg-white/10" />
      <span className="grid gap-2.5">
        <span className="h-5 w-48 max-w-full bg-white/10" />
        <span className="h-3 w-80 max-w-full bg-white/5" />
      </span>
      <span className="h-3 w-16 bg-white/5" />
    </li>
  );
}
