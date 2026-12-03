/**
 * Shared HireHeaven UI building blocks (consistent look across pages).
 */
import React from "react";
import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

/** Soft branded page background with blurred colour orbs. */
export const PageBackdrop = ({ children, className }: { children: React.ReactNode; className?: string }) => (
  <div className={cn("relative min-h-screen overflow-hidden bg-slate-50 dark:bg-slate-950", className)}>
    <div aria-hidden className="pointer-events-none absolute inset-0">
      <div className="absolute -top-40 -left-32 h-[32rem] w-[32rem] rounded-full bg-blue-300/25 dark:bg-blue-700/15 blur-3xl" />
      <div className="absolute top-20 -right-40 h-[30rem] w-[30rem] rounded-full bg-violet-300/25 dark:bg-violet-700/15 blur-3xl" />
      <div
        className="absolute inset-x-0 top-0 h-[28rem] opacity-50 dark:opacity-20"
        style={{
          backgroundImage: "radial-gradient(rgb(99 102 241 / 0.18) 1px, transparent 1px)",
          backgroundSize: "22px 22px",
          maskImage: "linear-gradient(to bottom, black, transparent)",
        }}
      />
    </div>
    <div className="relative">{children}</div>
  </div>
);

/** Gradient square with an icon. */
export const IconTile = ({
  icon: Icon,
  tone = "from-blue-600 to-violet-600",
  size = "md",
  className,
}: {
  icon: LucideIcon;
  tone?: string;
  size?: "sm" | "md" | "lg";
  className?: string;
}) => {
  const box = size === "sm" ? "h-8 w-8 rounded-lg" : size === "lg" ? "h-14 w-14 rounded-2xl" : "h-11 w-11 rounded-xl";
  const ic = size === "sm" ? 15 : size === "lg" ? 26 : 20;
  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center justify-center bg-gradient-to-br text-white shadow-md shadow-indigo-500/20",
        tone,
        box,
        className
      )}
    >
      <Icon size={ic} />
    </span>
  );
};

/** Main content card with an optional icon header. */
export const SectionCard = ({
  icon,
  tone,
  title,
  subtitle,
  action,
  children,
  className,
  bodyClassName,
}: {
  icon?: LucideIcon;
  tone?: string;
  title?: React.ReactNode;
  subtitle?: React.ReactNode;
  action?: React.ReactNode;
  children?: React.ReactNode;
  className?: string;
  bodyClassName?: string;
}) => (
  <section
    className={cn(
      "rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-slate-900/70 shadow-[0_10px_40px_-18px_rgba(30,27,75,0.25)] backdrop-blur",
      className
    )}
  >
    {(title || action) && (
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-white/5 px-5 py-4 sm:px-6">
        <div className="flex items-center gap-3 min-w-0">
          {icon && <IconTile icon={icon} tone={tone} />}
          <div className="min-w-0">
            {title && <h2 className="text-lg font-bold leading-tight">{title}</h2>}
            {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
          </div>
        </div>
        {action}
      </header>
    )}
    <div className={cn("p-5 sm:p-6", bodyClassName)}>{children}</div>
  </section>
);

/** Small rounded label. */
export const Chip = ({
  icon: Icon,
  children,
  className,
}: {
  icon?: LucideIcon;
  children: React.ReactNode;
  className?: string;
}) => (
  <span
    className={cn(
      "inline-flex items-center gap-1.5 rounded-full bg-slate-100 dark:bg-slate-800 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-300",
      className
    )}
  >
    {Icon && <Icon size={13} />}
    {children}
  </span>
);

/** Friendly empty state. */
export const EmptyState = ({
  icon: Icon,
  title,
  text,
  action,
}: {
  icon: LucideIcon;
  title: string;
  text?: string;
  action?: React.ReactNode;
}) => (
  <div className="flex flex-col items-center justify-center py-14 text-center">
    <div className="relative">
      <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-blue-500 to-violet-500 opacity-20 blur-xl" />
      <span className="relative flex h-16 w-16 items-center justify-center rounded-3xl bg-gradient-to-br from-blue-50 to-violet-50 dark:from-slate-800 dark:to-slate-800 border border-indigo-100 dark:border-white/10">
        <Icon size={28} className="text-indigo-500" />
      </span>
    </div>
    <h3 className="mt-4 text-lg font-semibold">{title}</h3>
    {text && <p className="mt-1 max-w-sm text-sm text-muted-foreground">{text}</p>}
    {action && <div className="mt-5">{action}</div>}
  </div>
);

/** Pulsing placeholder while content loads. */
export const Skeleton = ({ className }: { className?: string }) => (
  <div className={cn("animate-pulse rounded-xl bg-slate-200/80 dark:bg-slate-800", className)} />
);

/** "3 days ago" style relative date. */
export const timeAgo = (iso?: string) => {
  if (!iso) return "";
  const s = Math.max(1, Math.floor((Date.now() - new Date(iso).getTime()) / 1000));
  const units: [number, string][] = [
    [31536000, "year"],
    [2592000, "month"],
    [604800, "week"],
    [86400, "day"],
    [3600, "hour"],
    [60, "minute"],
  ];
  for (const [secs, name] of units) {
    const v = Math.floor(s / secs);
    if (v >= 1) return `${v} ${name}${v > 1 ? "s" : ""} ago`;
  }
  return "just now";
};

/** "₹12,00,000" style salary in Indian format. */
export const formatSalary = (n?: number | string | null) => {
  const v = Number(n);
  if (!v) return "Not disclosed";
  if (v >= 100000) return `₹${(v / 100000).toFixed(v % 100000 === 0 ? 0 : 1)} LPA`;
  return `₹${v.toLocaleString("en-IN")}`;
};
