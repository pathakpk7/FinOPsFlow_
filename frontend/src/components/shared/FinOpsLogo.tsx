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
  return (
    <div className="flex items-center gap-2.5">
      <img
        src="/finopsflow-logo.png"
        alt="FinOpsFlow"
        width={size}
        height={size}
        style={{ width: size, height: size }}
        className="shrink-0 rounded-[24%] object-cover shadow-sm shadow-teal-500/20"
        draggable={false}
      />

      {showWordmark && (
        <div className="min-w-0">
          <p className="text-sm font-semibold tracking-tight text-slate-900 dark:text-slate-50">
            FinOps<span className="text-teal-600 dark:text-teal-400">Flow</span>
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
