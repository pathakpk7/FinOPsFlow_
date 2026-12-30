import { useId } from 'react';

interface FinOpsLogoProps {
  size?: number;
  showWordmark?: boolean;
  subtitle?: string;
}

export function FinOpsLogo({
  size = 34,
  showWordmark = true,
  subtitle = 'Cost & Unit Economics',
}: FinOpsLogoProps) {
  const uid = useId().replace(/:/g, '');
  const bgId = `${uid}-bg`;
  const barsId = `${uid}-bars`;
  const flowId = `${uid}-flow`;

  return (
    <div className="flex items-center gap-2.5">
      <svg
        width={size}
        height={size}
        viewBox="0 0 64 64"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id={bgId} x1="8" y1="6" x2="56" y2="58" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#132038" />
            <stop offset="100%" stopColor="#090d16" />
          </linearGradient>
          <linearGradient id={barsId} x1="16" y1="46" x2="48" y2="18" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#6366f1" />
            <stop offset="100%" stopColor="#38bdf8" />
          </linearGradient>
          <linearGradient id={flowId} x1="14" y1="38" x2="52" y2="16" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#38bdf8" />
            <stop offset="100%" stopColor="#10b981" />
          </linearGradient>
        </defs>
        <rect
          x="2"
          y="2"
          width="60"
          height="60"
          rx="16"
          fill={`url(#${bgId})`}
          stroke="#38bdf8"
          strokeOpacity="0.35"
          strokeWidth="2"
        />
        <rect x="15" y="34" width="7" height="14" rx="3.5" fill={`url(#${barsId})`} fillOpacity="0.65" />
        <rect x="28.5" y="26" width="7" height="22" rx="3.5" fill={`url(#${barsId})`} fillOpacity="0.85" />
        <rect x="42" y="18" width="7" height="30" rx="3.5" fill={`url(#${barsId})`} />
        <path
          d="M14 29C21 29 24 21 31 21C37 21 40 16 49 14"
          stroke={`url(#${flowId})`}
          strokeWidth="3.2"
          strokeLinecap="round"
        />
        <circle cx="49" cy="14" r="3.2" fill="#10b981" />
      </svg>

      {showWordmark && (
        <div className="min-w-0">
          <p className="text-sm font-semibold tracking-tight text-slate-900 dark:text-slate-50">
            FinOps<span className="text-sky-500">Flow</span>
          </p>
          {subtitle && (
            <p className="truncate text-[11px] text-slate-500 dark:text-slate-400">
              {subtitle}
            </p>
          )}
        </div>
      )}
    </div>
  );
}
