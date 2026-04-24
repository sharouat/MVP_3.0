// Shared shimmer skeleton primitives — used by runs list and run detail loading states.

/** A single shimmer line. Width is a Tailwind `w-*` class string. */
export function SkeletonLine({
  width = 'w-full',
  height = 'h-3',
  className = '',
}: {
  width?: string;
  height?: string;
  className?: string;
}) {
  return (
    <div
      className={`bg-surface-container-high rounded animate-pulse ${width} ${height} ${className}`}
    />
  );
}

/** A shimmer block — used for card-shaped placeholders. */
export function SkeletonBlock({
  className = '',
}: {
  className?: string;
}) {
  return (
    <div className={`bg-surface-container-high rounded-lg animate-pulse ${className}`} />
  );
}
