"use client";
/**
 * Shared marketing-section building blocks (home page + tool pages).
 */
import React from "react";
import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import TiltCard from "./tilt-card";

/* ------------------------------------------------------------------ */
export const SectionHeading = ({
  eyebrow,
  icon: Icon,
  title,
  highlight,
  subtitle,
  align = "center",
  className,
}: {
  eyebrow: string;
  icon?: LucideIcon;
  title: string;
  highlight?: string; // gradient part appended after title
  subtitle?: string;
  align?: "center" | "left";
  className?: string;
}) => (
  <div className={cn(align === "center" ? "text-center mx-auto" : "text-left", "max-w-2xl", className)}>
    <span className="inline-flex items-center gap-2 rounded-full border border-indigo-200 dark:border-indigo-500/30 bg-white/70 dark:bg-indigo-500/10 px-4 py-1.5 text-sm font-semibold uppercase tracking-wider text-indigo-700 dark:text-indigo-300 backdrop-blur">
      {Icon && <Icon size={15} />} {eyebrow}
    </span>
    <h2 className="mt-4 text-3xl font-extrabold tracking-tight md:text-5xl">
      {title}{" "}
      {highlight && (
        <span className="bg-gradient-to-r from-blue-600 via-indigo-500 to-violet-500 bg-clip-text text-transparent">
          {highlight}
        </span>
      )}
    </h2>
    {subtitle && <p className="mt-3 text-muted-foreground md:text-lg">{subtitle}</p>}
  </div>
);

/* ------------------------------------------------------------------ */
export interface Step {
  icon: LucideIcon;
  title: string;
  description: string;
}

/** Numbered steps connected by a glowing gradient line. */
export const StepsTimeline = ({ steps }: { steps: Step[] }) => (
  <div className="relative mx-auto max-w-6xl">
    {/* connector line (desktop) */}
    <div
      aria-hidden
      className="absolute left-[12%] right-[12%] top-10 hidden h-0.5 bg-gradient-to-r from-blue-500 via-indigo-500 to-violet-500 opacity-40 md:block"
    />
    <div className={cn("grid gap-6", steps.length === 4 ? "sm:grid-cols-2 md:grid-cols-4" : "md:grid-cols-3")}>
      {steps.map(({ icon: Icon, title, description }, i) => (
        <div key={title} className="group relative flex flex-col items-center text-center">
          <div className="relative">
            <div className="absolute inset-0 rounded-3xl bg-gradient-to-br from-blue-500 to-violet-500 opacity-40 blur-xl transition-opacity group-hover:opacity-70" />
            <div className="relative flex h-20 w-20 items-center justify-center rounded-3xl bg-gradient-to-br from-blue-600 to-violet-600 text-white shadow-[inset_0_-6px_12px_rgba(0,0,0,0.2),inset_0_4px_10px_rgba(255,255,255,0.35)] transition-transform duration-300 group-hover:-translate-y-1 group-hover:rotate-[-4deg]">
              <Icon size={32} />
            </div>
            <span className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full border-2 border-white dark:border-slate-900 bg-amber-400 text-xs font-extrabold text-slate-900 shadow">
              {i + 1}
            </span>
          </div>
          <div className="mt-5 w-full rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/80 dark:bg-slate-900/70 p-5 backdrop-blur transition group-hover:border-indigo-300 group-hover:shadow-[0_18px_40px_-20px_rgba(79,70,229,0.5)]">
            <h3 className="font-bold text-lg">{title}</h3>
            <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{description}</p>
          </div>
        </div>
      ))}
    </div>
  </div>
);

/* ------------------------------------------------------------------ */
export interface Feature {
  icon: LucideIcon;
  title: string;
  description: string;
  tone?: string; // tailwind gradient e.g. "from-blue-500 to-indigo-600"
}

const TONES = [
  "from-blue-500 to-indigo-600",
  "from-violet-500 to-purple-600",
  "from-emerald-500 to-teal-600",
  "from-amber-400 to-orange-500",
];

/** Feature cards with gradient icon tiles and a 3D tilt on hover. */
export const FeatureGrid = ({ features }: { features: Feature[] }) => (
  <div className="mx-auto grid max-w-6xl gap-5 sm:grid-cols-2 lg:grid-cols-4">
    {features.map(({ icon: Icon, title, description, tone }, i) => (
      <TiltCard
        key={title}
        max={8}
        className="rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-slate-900/70 p-6 backdrop-blur hover:border-indigo-300 hover:shadow-[0_24px_50px_-24px_rgba(79,70,229,0.55)]"
      >
        <div
          className={cn(
            "flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br text-white shadow-lg [transform:translateZ(30px)]",
            tone || TONES[i % TONES.length]
          )}
        >
          <Icon size={22} />
        </div>
        <h3 className="mt-4 font-bold text-lg [transform:translateZ(20px)]">{title}</h3>
        <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{description}</p>
      </TiltCard>
    ))}
  </div>
);

/* ------------------------------------------------------------------ */
/** Animated circular score (0-100). */
export const ScoreRing = ({
  score,
  size = 128,
  label = "out of 100",
  stroke = 9,
}: {
  score: number;
  size?: number;
  label?: string;
  stroke?: number;
}) => {
  score = Math.max(0, Math.min(100, Math.round(Number(score) || 0)));
  const r = 50 - stroke / 2 - 1;
  const c = 2 * Math.PI * r;
  const color = score >= 80 ? "#10b981" : score >= 60 ? "#f59e0b" : "#ef4444";
  return (
    <div className="relative shrink-0" style={{ width: size, height: size, minWidth: size }}>
      <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
        <circle cx="50" cy="50" r={r} fill="none" className="stroke-slate-200 dark:stroke-white/10" strokeWidth={stroke} />
        <circle
          cx="50"
          cy="50"
          r={r}
          fill="none"
          stroke={color}
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={c}
          className="hh-ring"
          style={{ "--ring-from": `${c}`, "--ring-to": `${c * (1 - score / 100)}`, strokeDashoffset: c * (1 - score / 100) } as React.CSSProperties}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-extrabold leading-none" style={{ fontSize: size * 0.28, color }}>
          {score}
        </span>
        <span className="mt-1 whitespace-nowrap text-[10px] text-muted-foreground">{label}</span>
      </div>
    </div>
  );
};

/* ------------------------------------------------------------------ */
/** Shared hero layout for tool pages (Resume Analyzer, Career Guidance). */
export const ToolHero = ({
  badgeIcon: BadgeIcon,
  badge,
  title,
  highlight,
  subtitle,
  primary,
  secondary,
  trust,
  visual,
}: {
  badgeIcon: LucideIcon;
  badge: string;
  title: string;
  highlight: string;
  subtitle: string;
  primary: React.ReactNode;
  secondary?: React.ReactNode;
  trust: string[];
  visual: React.ReactNode;
}) => (
  <section className="relative overflow-hidden bg-gradient-to-b from-indigo-50 via-white to-transparent dark:from-slate-950 dark:via-slate-950 dark:to-transparent">
    <div aria-hidden className="pointer-events-none absolute inset-0">
      <div className="hh-orb absolute -left-24 -top-32 h-[28rem] w-[28rem] rounded-full bg-blue-400/30 dark:bg-blue-600/25 blur-3xl" />
      <div className="hh-orb absolute -right-24 top-10 h-[30rem] w-[30rem] rounded-full bg-violet-400/30 dark:bg-violet-600/25 blur-3xl" style={{ animationDelay: "-6s" }} />
      <div className="hh-grid-floor absolute inset-x-[-25%] bottom-[-5%] h-[45%] opacity-30 dark:opacity-20" />
    </div>
    <div className="container relative mx-auto px-5 pb-20 pt-14 md:pb-24 md:pt-20">
      <div className="grid items-center gap-14 lg:grid-cols-2">
        <div className="flex flex-col items-center text-center lg:items-start lg:text-left">
          <span className="animate-in fade-in slide-in-from-bottom-3 duration-700 inline-flex items-center gap-2 rounded-full border border-indigo-200 dark:border-indigo-500/30 bg-white/70 dark:bg-indigo-500/10 px-4 py-1.5 text-sm font-medium text-indigo-700 dark:text-indigo-300 backdrop-blur">
            <BadgeIcon size={14} /> {badge}
          </span>
          <h1 className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-150 fill-mode-both mt-6 text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
            {title}
            <span className="block bg-gradient-to-r from-blue-600 via-indigo-500 to-violet-500 bg-clip-text pb-2 text-transparent">
              {highlight}
            </span>
          </h1>
          <p className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-300 fill-mode-both mt-5 max-w-xl text-lg leading-relaxed text-muted-foreground">
            {subtitle}
          </p>
          <div className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-500 fill-mode-both mt-8 flex flex-wrap items-center justify-center gap-3 lg:justify-start">
            {primary}
            {secondary}
          </div>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm text-muted-foreground lg:justify-start">
            {trust.map((t) => (
              <span key={t} className="inline-flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> {t}
              </span>
            ))}
          </div>
        </div>
        <div className="relative mx-auto w-full max-w-md px-6 lg:max-w-lg">{visual}</div>
      </div>
    </div>
  </section>
);

/** Primary gradient call-to-action button. */
export const GradientButton = ({
  children,
  className,
  ...props
}: React.ButtonHTMLAttributes<HTMLButtonElement>) => (
  <button
    {...props}
    className={cn(
      "hh-shine inline-flex h-12 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-7 font-semibold text-white shadow-lg shadow-indigo-500/30 transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-indigo-500/40 disabled:opacity-60 disabled:hover:translate-y-0",
      className
    )}
  >
    {children}
  </button>
);
