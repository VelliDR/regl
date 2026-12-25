interface CycleRingProps {
  readonly cycleDay?: number | undefined;
  readonly estimatedCycleLength: number;
  readonly daysUntilPeriod?: number | undefined;
  readonly isPeriodDueToday?: boolean | undefined;
  readonly size?: number | undefined;
  readonly accentColor?: string | undefined;
}

export function CycleRing({
  cycleDay,
  estimatedCycleLength,
  daysUntilPeriod,
  isPeriodDueToday,
  size: customSize,
  accentColor,
}: CycleRingProps) {
  const size = customSize ?? 148;
  const strokeWidth = 10;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const ringColor = accentColor ?? "var(--accent-primary)";

  const progress = cycleDay
    ? Math.min(1, Math.max(0.03, cycleDay / estimatedCycleLength))
    : 0;
  const strokeDashoffset = circumference - progress * circumference;

  let subtitle = "Kayıt ekleyin";
  if (isPeriodDueToday) {
    subtitle = "Bugün bekleniyor";
  } else if (daysUntilPeriod !== undefined) {
    if (daysUntilPeriod > 0) {
      subtitle = `Adete ${daysUntilPeriod} gün`;
    } else {
      subtitle = `${Math.abs(daysUntilPeriod)} gün gecikti`;
    }
  }

  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        margin: "4px auto 8px",
        position: "relative",
        width: `${size}px`,
        height: `${size}px`,
      }}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        style={{ transform: "rotate(-90deg)" }}
      >
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="var(--bg-elevated)"
          strokeWidth={strokeWidth}
        />
        {cycleDay && (
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={ringColor}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            style={{ transition: "stroke-dashoffset 0.5s ease, stroke 0.25s ease" }}
          />
        )}
      </svg>

      <div
        style={{
          position: "absolute",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          textAlign: "center",
          padding: "0 12px",
        }}
      >
        <span
          style={{
            fontSize: "27px",
            fontWeight: "800",
            color: "var(--text-primary)",
            lineHeight: 1.1,
            letterSpacing: "-0.02em",
          }}
        >
          {cycleDay ? `${cycleDay}. Gün` : "—"}
        </span>
        <span
          style={{
            fontSize: "12px",
            fontWeight: "500",
            color: "var(--text-secondary)",
            marginTop: "5px",
          }}
        >
          {subtitle}
        </span>
      </div>
    </div>
  );
}
