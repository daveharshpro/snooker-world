import type { BallColor, Level } from '@/lib/learn/types';

/** A glossy numbered ball: the chapter badge used across the Learn pages. */
export function BallBadge({ c, n, size = 44 }: { c: BallColor; n: number | string; size?: number }) {
  const dark = c === 'yellow' || c === 'white' || c === 'pink';
  return (
    <svg className="ln-ballbadge" viewBox="0 0 40 40" width={size} height={size} aria-hidden="true">
      <circle cx={20} cy={20} r={18.5} fill={`url(#ln-g-${c})`} stroke="rgba(0,0,0,.35)" />
      <circle cx={20} cy={20} r={10} fill="rgba(255,255,255,.92)" opacity={dark ? 0 : 1} />
      <text x={20} y={20} dy=".36em" textAnchor="middle" fontSize={n.toString().length > 1 ? 11.5 : 13} fontWeight={800} fill="#111">{n}</text>
    </svg>
  );
}

export const LEVEL_COLOR: Record<Level, string> = {
  beginner: 'var(--ball-green)', intermediate: 'var(--ball-yellow)', advanced: 'var(--ball-red)',
};
