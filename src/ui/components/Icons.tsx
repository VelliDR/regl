import type { JSX } from "preact";
import type { CyclePhaseKey } from "../phaseSchedule";

export interface IconProps {
  readonly size?: number;
  readonly color?: string;
  readonly strokeWidth?: number;
  readonly className?: string;
  readonly style?: JSX.CSSProperties;
}

const baseSvgProps = (
  size: number,
  color: string,
  strokeWidth: number,
  style?: JSX.CSSProperties,
  className?: string,
) => ({
  width: size,
  height: size,
  viewBox: "0 0 24 24",
  fill: "none",
  stroke: color,
  strokeWidth,
  strokeLinecap: "round" as const,
  strokeLinejoin: "round" as const,
  "aria-hidden": true as const,
  className,
  style: {
    display: "inline-block",
    flexShrink: 0,
    verticalAlign: "middle",
    ...style,
  },
});

/** Minimal brand emblem matching public/icon.svg */
export function BrandMark({
  size = 48,
  style,
}: {
  readonly size?: number;
  readonly style?: JSX.CSSProperties;
}) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      fill="none"
      aria-hidden="true"
      style={{ display: "inline-block", flexShrink: 0, ...style }}
    >
      <defs>
        <linearGradient id="regl-brand-grad" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#e67885" />
          <stop offset="100%" stopColor="#b8485c" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="18" fill="var(--bg-elevated)" />
      <circle
        cx="32"
        cy="32"
        r="19"
        stroke="var(--border-strong)"
        strokeWidth="3.5"
      />
      <path
        d="M32 13A19 19 0 0 1 51 32"
        stroke="url(#regl-brand-grad)"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <circle cx="32" cy="32" r="6" fill="url(#regl-brand-grad)" />
    </svg>
  );
}

export function IconToday({
  size = 20,
  color = "currentColor",
  strokeWidth = 1.8,
  style,
  className,
}: IconProps) {
  return (
    <svg {...baseSvgProps(size, color, strokeWidth, style, className)}>
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 3.5A8.5 8.5 0 0 1 20.5 12" strokeWidth={strokeWidth + 0.5} />
      <circle cx="12" cy="12" r="2.5" fill={color} stroke="none" />
    </svg>
  );
}

export function IconCalendar({
  size = 20,
  color = "currentColor",
  strokeWidth = 1.8,
  style,
  className,
}: IconProps) {
  return (
    <svg {...baseSvgProps(size, color, strokeWidth, style, className)}>
      <rect x="3" y="4.5" width="18" height="16.5" rx="3" />
      <path d="M3 9.5h18" />
      <path d="M8 2.5v4" />
      <path d="M16 2.5v4" />
      <circle cx="8.5" cy="14" r="1" fill={color} stroke="none" />
      <circle cx="12" cy="14" r="1" fill={color} stroke="none" />
      <circle cx="15.5" cy="14" r="1" fill={color} stroke="none" />
    </svg>
  );
}

export function IconTrend({
  size = 20,
  color = "currentColor",
  strokeWidth = 1.8,
  style,
  className,
}: IconProps) {
  return (
    <svg {...baseSvgProps(size, color, strokeWidth, style, className)}>
      <path d="M3 17l5.5-5.5 4 4L21 7" />
      <path d="M15.5 7H21v5.5" />
    </svg>
  );
}

export function IconBarChart({
  size = 20,
  color = "currentColor",
  strokeWidth = 1.8,
  style,
  className,
}: IconProps) {
  return (
    <svg {...baseSvgProps(size, color, strokeWidth, style, className)}>
      <path d="M4 20h16" />
      <rect x="5.5" y="11" width="3" height="9" rx="1" />
      <rect x="10.5" y="6" width="3" height="14" rx="1" />
      <rect x="15.5" y="9" width="3" height="11" rx="1" />
    </svg>
  );
}

export function IconSettings({
  size = 20,
  color = "currentColor",
  strokeWidth = 1.8,
  style,
  className,
}: IconProps) {
  return (
    <svg {...baseSvgProps(size, color, strokeWidth, style, className)}>
      <path d="M4 7h4" />
      <path d="M12 7h8" />
      <circle cx="10" cy="7" r="2" />
      <path d="M4 17h10" />
      <path d="M18 17h2" />
      <circle cx="16" cy="17" r="2" />
    </svg>
  );
}

export function IconDroplet({
  size = 20,
  color = "currentColor",
  strokeWidth = 1.8,
  style,
  className,
}: IconProps) {
  return (
    <svg {...baseSvgProps(size, color, strokeWidth, style, className)}>
      <path d="M12 3.2C12 3.2 6 10.1 6 14.3a6 6 0 0 0 12 0C18 10.1 12 3.2 12 3.2z" />
      <path d="M9.5 14.8a2.5 2.5 0 0 0 2.5 2.4" opacity="0.65" />
    </svg>
  );
}

export function IconLeaf({
  size = 20,
  color = "currentColor",
  strokeWidth = 1.8,
  style,
  className,
}: IconProps) {
  return (
    <svg {...baseSvgProps(size, color, strokeWidth, style, className)}>
      <path d="M5 19c.5-7 5-12.5 14-14-1.5 9-7 13.5-14 14z" />
      <path d="M5 19l7.5-7.5" />
    </svg>
  );
}

export function IconBloom({
  size = 20,
  color = "currentColor",
  strokeWidth = 1.8,
  style,
  className,
}: IconProps) {
  return (
    <svg {...baseSvgProps(size, color, strokeWidth, style, className)}>
      <circle cx="12" cy="12" r="3" />
      <path d="M12 3.5v3" />
      <path d="M12 17.5v3" />
      <path d="M3.5 12h3" />
      <path d="M17.5 12h3" />
      <path d="M6 6l2.1 2.1" />
      <path d="M15.9 15.9L18 18" />
      <path d="M18 6l-2.1 2.1" />
      <path d="M8.1 15.9L6 18" />
    </svg>
  );
}

export function IconMoon({
  size = 20,
  color = "currentColor",
  strokeWidth = 1.8,
  style,
  className,
}: IconProps) {
  return (
    <svg {...baseSvgProps(size, color, strokeWidth, style, className)}>
      <path d="M19.5 14.2A7.5 7.5 0 0 1 9.8 4.5a7.5 7.5 0 1 0 9.7 9.7z" />
    </svg>
  );
}

export function IconSun({
  size = 20,
  color = "currentColor",
  strokeWidth = 1.8,
  style,
  className,
}: IconProps) {
  return (
    <svg {...baseSvgProps(size, color, strokeWidth, style, className)}>
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2" />
      <path d="M12 19.5v2" />
      <path d="M4.2 4.2l1.4 1.4" />
      <path d="M18.4 18.4l1.4 1.4" />
      <path d="M2.5 12h2" />
      <path d="M19.5 12h2" />
      <path d="M4.2 19.8l1.4-1.4" />
      <path d="M18.4 5.6l1.4-1.4" />
    </svg>
  );
}

export function IconMonitor({
  size = 20,
  color = "currentColor",
  strokeWidth = 1.8,
  style,
  className,
}: IconProps) {
  return (
    <svg {...baseSvgProps(size, color, strokeWidth, style, className)}>
      <rect x="3" y="4" width="18" height="12" rx="2" />
      <path d="M8 20h8" />
      <path d="M12 16v4" />
    </svg>
  );
}

export function IconThermometer({
  size = 20,
  color = "currentColor",
  strokeWidth = 1.8,
  style,
  className,
}: IconProps) {
  return (
    <svg {...baseSvgProps(size, color, strokeWidth, style, className)}>
      <path d="M14 14.76V5a2 2 0 0 0-4 0v9.76a4 4 0 1 0 4 0z" />
      <circle cx="12" cy="17" r="1.5" fill={color} stroke="none" />
      <path d="M12 11v5" />
    </svg>
  );
}

export function IconMucus({
  size = 20,
  color = "currentColor",
  strokeWidth = 1.8,
  style,
  className,
}: IconProps) {
  return (
    <svg {...baseSvgProps(size, color, strokeWidth, style, className)}>
      <path d="M4 10c2-2 4-2 6 0s4 2 6 0 4-2 4-2" />
      <path d="M4 15.5c2-2 4-2 6 0s4 2 6 0 4-2 4-2" />
    </svg>
  );
}

export function IconCervix({
  size = 20,
  color = "currentColor",
  strokeWidth = 1.8,
  style,
  className,
}: IconProps) {
  return (
    <svg {...baseSvgProps(size, color, strokeWidth, style, className)}>
      <circle cx="12" cy="12" r="8" />
      <circle cx="12" cy="12" r="3" />
    </svg>
  );
}

export function IconActivity({
  size = 20,
  color = "currentColor",
  strokeWidth = 1.8,
  style,
  className,
}: IconProps) {
  return (
    <svg {...baseSvgProps(size, color, strokeWidth, style, className)}>
      <path d="M3 12h3.5l2.5-6 4 12 2.5-6H21" />
    </svg>
  );
}

export function IconMood({
  size = 20,
  color = "currentColor",
  strokeWidth = 1.8,
  style,
  className,
}: IconProps) {
  return (
    <svg {...baseSvgProps(size, color, strokeWidth, style, className)}>
      <circle cx="12" cy="12" r="9" />
      <path d="M8.5 14.5a4 4 0 0 0 7 0" />
      <circle cx="9" cy="10" r="1" fill={color} stroke="none" />
      <circle cx="15" cy="10" r="1" fill={color} stroke="none" />
    </svg>
  );
}

export function IconHeart({
  size = 20,
  color = "currentColor",
  strokeWidth = 1.8,
  style,
  className,
}: IconProps) {
  return (
    <svg {...baseSvgProps(size, color, strokeWidth, style, className)}>
      <path d="M12 20s-7-4.5-8.5-8.8A4.8 4.8 0 0 1 12 6.8a4.8 4.8 0 0 1 8.5 4.4C19 15.5 12 20 12 20z" />
    </svg>
  );
}

export function IconNote({
  size = 20,
  color = "currentColor",
  strokeWidth = 1.8,
  style,
  className,
}: IconProps) {
  return (
    <svg {...baseSvgProps(size, color, strokeWidth, style, className)}>
      <path d="M6 3h9l4 4v14H6a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z" />
      <path d="M15 3v4h4" />
      <path d="M8.5 12h7" />
      <path d="M8.5 16h5" />
    </svg>
  );
}

export function IconShield({
  size = 20,
  color = "currentColor",
  strokeWidth = 1.8,
  style,
  className,
}: IconProps) {
  return (
    <svg {...baseSvgProps(size, color, strokeWidth, style, className)}>
      <path d="M12 3l7 3v5.5c0 4.6-3 8.1-7 9.5-4-1.4-7-4.9-7-9.5V6l7-3z" />
      <path d="M9 12l2 2 4-4" />
    </svg>
  );
}

export function IconAlert({
  size = 20,
  color = "currentColor",
  strokeWidth = 1.8,
  style,
  className,
}: IconProps) {
  return (
    <svg {...baseSvgProps(size, color, strokeWidth, style, className)}>
      <path d="M10.3 4.3L2.8 17.5a2 2 0 0 0 1.7 3h15a2 2 0 0 0 1.7-3L13.7 4.3a2 2 0 0 0-3.4 0z" />
      <path d="M12 9.5v4" />
      <circle cx="12" cy="16.8" r="0.9" fill={color} stroke="none" />
    </svg>
  );
}

export function IconClock({
  size = 20,
  color = "currentColor",
  strokeWidth = 1.8,
  style,
  className,
}: IconProps) {
  return (
    <svg {...baseSvgProps(size, color, strokeWidth, style, className)}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7v5l3 2" />
    </svg>
  );
}

export function IconBell({
  size = 20,
  color = "currentColor",
  strokeWidth = 1.8,
  style,
  className,
}: IconProps) {
  return (
    <svg {...baseSvgProps(size, color, strokeWidth, style, className)}>
      <path d="M18 15H6c1.2-1.5 1.8-3.4 1.8-5.5a4.2 4.2 0 1 1 8.4 0c0 2.1.6 4 1.8 5.5z" />
      <path d="M10 18.5a2 2 0 0 0 4 0" />
    </svg>
  );
}

export function IconLock({
  size = 20,
  color = "currentColor",
  strokeWidth = 1.8,
  style,
  className,
}: IconProps) {
  return (
    <svg {...baseSvgProps(size, color, strokeWidth, style, className)}>
      <rect x="5" y="11" width="14" height="10" rx="2.5" />
      <path d="M8 11V7.5a4 4 0 0 1 8 0V11" />
    </svg>
  );
}

export function IconUnlock({
  size = 20,
  color = "currentColor",
  strokeWidth = 1.8,
  style,
  className,
}: IconProps) {
  return (
    <svg {...baseSvgProps(size, color, strokeWidth, style, className)}>
      <rect x="5" y="11" width="14" height="10" rx="2.5" />
      <path d="M8 11V7.5a4 4 0 0 1 7.6-1.7" />
    </svg>
  );
}

export function IconKey({
  size = 20,
  color = "currentColor",
  strokeWidth = 1.8,
  style,
  className,
}: IconProps) {
  return (
    <svg {...baseSvgProps(size, color, strokeWidth, style, className)}>
      <circle cx="8" cy="15" r="4" />
      <path d="M11 12l8-8" />
      <path d="M16 7l2.5 2.5" />
      <path d="M18.5 4.5l2 2" />
    </svg>
  );
}

export function IconCheck({
  size = 18,
  color = "currentColor",
  strokeWidth = 2.2,
  style,
  className,
}: IconProps) {
  return (
    <svg {...baseSvgProps(size, color, strokeWidth, style, className)}>
      <path d="M5 12.5l4.5 4.5L19 7.5" />
    </svg>
  );
}

export function IconCheckCircle({
  size = 18,
  color = "currentColor",
  strokeWidth = 1.8,
  style,
  className,
}: IconProps) {
  return (
    <svg {...baseSvgProps(size, color, strokeWidth, style, className)}>
      <circle cx="12" cy="12" r="9" />
      <path d="M8.5 12.3l2.3 2.3 4.7-4.8" />
    </svg>
  );
}

export function IconX({
  size = 18,
  color = "currentColor",
  strokeWidth = 2,
  style,
  className,
}: IconProps) {
  return (
    <svg {...baseSvgProps(size, color, strokeWidth, style, className)}>
      <path d="M6 6l12 12" />
      <path d="M18 6L6 18" />
    </svg>
  );
}

export function IconChevronLeft({
  size = 20,
  color = "currentColor",
  strokeWidth = 2,
  style,
  className,
}: IconProps) {
  return (
    <svg {...baseSvgProps(size, color, strokeWidth, style, className)}>
      <path d="M15 5l-7 7 7 7" />
    </svg>
  );
}

export function IconChevronRight({
  size = 20,
  color = "currentColor",
  strokeWidth = 2,
  style,
  className,
}: IconProps) {
  return (
    <svg {...baseSvgProps(size, color, strokeWidth, style, className)}>
      <path d="M9 5l7 7-7 7" />
    </svg>
  );
}

export function IconChevronDown({
  size = 18,
  color = "currentColor",
  strokeWidth = 2,
  style,
  className,
}: IconProps) {
  return (
    <svg {...baseSvgProps(size, color, strokeWidth, style, className)}>
      <path d="M6 9l6 6 6-6" />
    </svg>
  );
}

export function IconArrowRight({
  size = 18,
  color = "currentColor",
  strokeWidth = 2,
  style,
  className,
}: IconProps) {
  return (
    <svg {...baseSvgProps(size, color, strokeWidth, style, className)}>
      <path d="M5 12h14" />
      <path d="M13 6l6 6-6 6" />
    </svg>
  );
}

export function IconArrowLeft({
  size = 18,
  color = "currentColor",
  strokeWidth = 2,
  style,
  className,
}: IconProps) {
  return (
    <svg {...baseSvgProps(size, color, strokeWidth, style, className)}>
      <path d="M19 12H5" />
      <path d="M11 6l-6 6 6 6" />
    </svg>
  );
}

export function IconPlus({
  size = 18,
  color = "currentColor",
  strokeWidth = 2,
  style,
  className,
}: IconProps) {
  return (
    <svg {...baseSvgProps(size, color, strokeWidth, style, className)}>
      <path d="M12 5v14" />
      <path d="M5 12h14" />
    </svg>
  );
}

export function IconMinus({
  size = 18,
  color = "currentColor",
  strokeWidth = 2,
  style,
  className,
}: IconProps) {
  return (
    <svg {...baseSvgProps(size, color, strokeWidth, style, className)}>
      <path d="M5 12h14" />
    </svg>
  );
}

export function IconDownload({
  size = 18,
  color = "currentColor",
  strokeWidth = 1.8,
  style,
  className,
}: IconProps) {
  return (
    <svg {...baseSvgProps(size, color, strokeWidth, style, className)}>
      <path d="M12 4v11" />
      <path d="M7.5 11.5L12 16l4.5-4.5" />
      <path d="M4 19h16" />
    </svg>
  );
}

export function IconUpload({
  size = 18,
  color = "currentColor",
  strokeWidth = 1.8,
  style,
  className,
}: IconProps) {
  return (
    <svg {...baseSvgProps(size, color, strokeWidth, style, className)}>
      <path d="M12 16V5" />
      <path d="M7.5 9.5L12 5l4.5 4.5" />
      <path d="M4 19h16" />
    </svg>
  );
}

export function IconFileTable({
  size = 18,
  color = "currentColor",
  strokeWidth = 1.8,
  style,
  className,
}: IconProps) {
  return (
    <svg {...baseSvgProps(size, color, strokeWidth, style, className)}>
      <rect x="4" y="4" width="16" height="16" rx="2.5" />
      <path d="M4 9.5h16" />
      <path d="M10 9.5V20" />
    </svg>
  );
}

export function IconPrinter({
  size = 18,
  color = "currentColor",
  strokeWidth = 1.8,
  style,
  className,
}: IconProps) {
  return (
    <svg {...baseSvgProps(size, color, strokeWidth, style, className)}>
      <path d="M7 8V4h10v4" />
      <rect x="4" y="8" width="16" height="8" rx="2" />
      <path d="M7 14h10v6H7v-6z" />
    </svg>
  );
}

export function IconTrash({
  size = 17,
  color = "currentColor",
  strokeWidth = 1.8,
  style,
  className,
}: IconProps) {
  return (
    <svg {...baseSvgProps(size, color, strokeWidth, style, className)}>
      <path d="M4 7h16" />
      <path d="M9 4h6" />
      <path d="M6.5 7l1 13h9l1-13" />
    </svg>
  );
}

export function IconBook({
  size = 18,
  color = "currentColor",
  strokeWidth = 1.8,
  style,
  className,
}: IconProps) {
  return (
    <svg {...baseSvgProps(size, color, strokeWidth, style, className)}>
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H20v16.5H6.5A2.5 2.5 0 0 0 4 22V5.5z" />
      <path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20" />
    </svg>
  );
}

export function IconInfo({
  size = 17,
  color = "currentColor",
  strokeWidth = 1.8,
  style,
  className,
}: IconProps) {
  return (
    <svg {...baseSvgProps(size, color, strokeWidth, style, className)}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 11v5" />
      <circle cx="12" cy="8" r="0.9" fill={color} stroke="none" />
    </svg>
  );
}

export function IconExternalLink({
  size = 16,
  color = "currentColor",
  strokeWidth = 1.8,
  style,
  className,
}: IconProps) {
  return (
    <svg {...baseSvgProps(size, color, strokeWidth, style, className)}>
      <path d="M14 4h6v6" />
      <path d="M10 14L20 4" />
      <path d="M18 13v5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h5" />
    </svg>
  );
}

export function IconRotateCcw({
  size = 17,
  color = "currentColor",
  strokeWidth = 1.8,
  style,
  className,
}: IconProps) {
  return (
    <svg {...baseSvgProps(size, color, strokeWidth, style, className)}>
      <path d="M4 10a8 8 0 1 1 2.3 5.7" />
      <path d="M4 5v5h5" />
    </svg>
  );
}

export function IconDatabase({
  size = 18,
  color = "currentColor",
  strokeWidth = 1.8,
  style,
  className,
}: IconProps) {
  return (
    <svg {...baseSvgProps(size, color, strokeWidth, style, className)}>
      <ellipse cx="12" cy="6" rx="7" ry="2.8" />
      <path d="M5 6v6c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8V6" />
      <path d="M5 12v6c0 1.5 3.1 2.8 7 2.8s7-1.3 7-2.8v-6" />
    </svg>
  );
}

export function IconSmartphone({
  size = 18,
  color = "currentColor",
  strokeWidth = 1.8,
  style,
  className,
}: IconProps) {
  return (
    <svg {...baseSvgProps(size, color, strokeWidth, style, className)}>
      <rect x="6" y="3" width="12" height="18" rx="2.5" />
      <path d="M11 17.5h2" />
    </svg>
  );
}

export function IconEye({
  size = 18,
  color = "currentColor",
  strokeWidth = 1.8,
  style,
  className,
}: IconProps) {
  return (
    <svg {...baseSvgProps(size, color, strokeWidth, style, className)}>
      <path d="M2.5 12s3.5-6 9.5-6 9.5 6 9.5 6-3.5 6-9.5 6-9.5-6-9.5-6z" />
      <circle cx="12" cy="12" r="2.8" />
    </svg>
  );
}

export function IconEyeOff({
  size = 18,
  color = "currentColor",
  strokeWidth = 1.8,
  style,
  className,
}: IconProps) {
  return (
    <svg {...baseSvgProps(size, color, strokeWidth, style, className)}>
      <path d="M3 3l18 18" />
      <path d="M10.6 6.2A9.7 9.7 0 0 1 12 6c6 0 9.5 6 9.5 6a16 16 0 0 1-3.3 4" />
      <path d="M6.4 6.4C4 8.2 2.5 12 2.5 12s3.5 6 9.5 6c1.5 0 2.9-.3 4.1-.9" />
    </svg>
  );
}

export function IconWifiOff({
  size = 18,
  color = "currentColor",
  strokeWidth = 1.8,
  style,
  className,
}: IconProps) {
  return (
    <svg {...baseSvgProps(size, color, strokeWidth, style, className)}>
      <path d="M3 3l18 18" />
      <path d="M8.5 16.5a5 5 0 0 1 6.2-.7" />
      <path d="M5 12.6a10 10 0 0 1 5.2-2.4" />
      <path d="M15.2 10.6a10 10 0 0 1 3.8 2" />
      <circle cx="12" cy="19.5" r="1" fill={color} stroke="none" />
    </svg>
  );
}

export function IconLayers({
  size = 18,
  color = "currentColor",
  strokeWidth = 1.8,
  style,
  className,
}: IconProps) {
  return (
    <svg {...baseSvgProps(size, color, strokeWidth, style, className)}>
      <path d="M12 3l9 4.5-9 4.5-9-4.5L12 3z" />
      <path d="M3 12.5L12 17l9-4.5" />
      <path d="M3 17l9 4.5 9-4.5" />
    </svg>
  );
}

export function IconRefresh({
  size = 17,
  color = "currentColor",
  strokeWidth = 1.8,
  style,
  className,
}: IconProps) {
  return (
    <svg {...baseSvgProps(size, color, strokeWidth, style, className)}>
      <path d="M20 11a8 8 0 0 0-14.5-4.6L4 8" />
      <path d="M4 4v4h4" />
      <path d="M4 13a8 8 0 0 0 14.5 4.6L20 16" />
      <path d="M20 20v-4h-4" />
    </svg>
  );
}

export function IconArchive({
  size = 18,
  color = "currentColor",
  strokeWidth = 1.8,
  style,
  className,
}: IconProps) {
  return (
    <svg {...baseSvgProps(size, color, strokeWidth, style, className)}>
      <rect x="3" y="4" width="18" height="4.5" rx="1.5" />
      <path d="M5 8.5V18a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8.5" />
      <path d="M10 13h4" />
    </svg>
  );
}

export function PhaseIcon({
  phase,
  size = 18,
  color = "currentColor",
  strokeWidth = 1.8,
}: {
  readonly phase: CyclePhaseKey;
  readonly size?: number;
  readonly color?: string;
  readonly strokeWidth?: number;
}) {
  switch (phase) {
    case "menstrual":
      return <IconDroplet size={size} color={color} strokeWidth={strokeWidth} />;
    case "follicular":
      return <IconLeaf size={size} color={color} strokeWidth={strokeWidth} />;
    case "ovulation":
      return <IconBloom size={size} color={color} strokeWidth={strokeWidth} />;
    case "luteal":
      return <IconMoon size={size} color={color} strokeWidth={strokeWidth} />;
  }
}
