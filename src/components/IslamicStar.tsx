interface IslamicStarProps {
  size?: number;
  className?: string;
  strokeWidth?: number;
}

/**
 * 8-burchakli islomiy yulduz (Khatam) — nozik geometrik aksent
 */
export function IslamicStar({ size = 24, className = '', strokeWidth = 1 }: IslamicStarProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      fill="none"
      className={className}
      xmlns="http://www.w3.org/2000/svg"
    >
      <g stroke="currentColor" strokeWidth={strokeWidth} strokeLinejoin="round">
        <path d="M50 5 L61 39 L95 50 L61 61 L50 95 L39 61 L5 50 L39 39 Z" />
        <path d="M50 15 L57 43 L85 50 L57 57 L50 85 L43 57 L15 50 L43 43 Z" opacity="0.4" />
      </g>
    </svg>
  );
}

/**
 * Nozik dekorativ ajratuvchi — markazda yulduzcha bilan
 */
export function OrnamentDivider({ className = '' }: { className?: string }) {
  return (
    <div className={`flex items-center gap-3 ${className}`}>
      <div className="flex-1 h-px bg-gradient-to-r from-transparent to-border" />
      <IslamicStar size={12} className="text-primary/40" strokeWidth={1.2} />
      <div className="flex-1 h-px bg-gradient-to-l from-transparent to-border" />
    </div>
  );
}
