"use client";
import {
  ArrowRight,
  BadgeCheck,
  CalendarCheck,
  ClipboardCheck,
  MapPin,
  Search,
  Sparkles,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { FormEvent, useEffect, useRef, useState } from "react";
import Image from "next/image";
import TiltCard from "./tilt-card";

const WORDS = ["Dream Job", "Next Role", "Big Break", "First Offer"];
const POPULAR = ["React", "Data Science", "AI / ML", "Full Stack", "Remote"];
const STATS = [
  { value: 10, suffix: "k+", label: "Active Jobs" },
  { value: 5, suffix: "k+", label: "Companies" },
  { value: 50, suffix: "k+", label: "Job Seekers" },
];

const reducedMotion = () =>
  typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

/* ---------- small glass card floating at a corner of the hero image ---------- */
const CornerCard = ({
  className = "",
  z,
  delay = "0s",
  children,
}: {
  className?: string;
  z: number;
  delay?: string;
  children: React.ReactNode;
}) => (
  <div
    className={`hh-float absolute rounded-2xl border border-white/80 dark:border-white/10 bg-white/90 dark:bg-slate-900/90 px-3 py-2.5 shadow-[0_18px_40px_-14px_rgba(79,70,229,0.45)] backdrop-blur-md ${className}`}
    style={{ "--z": `${z}px`, animationDelay: delay } as React.CSSProperties}
  >
    {children}
  </div>
);

/* ---------- number that counts up when scrolled into view ---------- */
const CountUp = ({ value, suffix }: { value: number; suffix: string }) => {
  const ref = useRef<HTMLSpanElement>(null);
  const [n, setN] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (reducedMotion()) return setN(value);
    const io = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      io.disconnect();
      const start = performance.now();
      const tick = (t: number) => {
        const p = Math.min(1, (t - start) / 1400);
        setN(Math.round(value * (1 - Math.pow(1 - p, 3))));
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    io.observe(el);
    return () => io.disconnect();
  }, [value]);
  return (
    <span ref={ref}>
      {n}
      {suffix}
    </span>
  );
};

const Hero = () => {
  const router = useRouter();
  const [wordIdx, setWordIdx] = useState(0);
  const [title, setTitle] = useState("");
  const [location, setLocation] = useState("");
  const sectionRef = useRef<HTMLElement>(null);

  // rotating headline word
  useEffect(() => {
    if (reducedMotion()) return;
    const id = setInterval(() => setWordIdx((i) => (i + 1) % WORDS.length), 2600);
    return () => clearInterval(id);
  }, []);

  const onSearch = (e: FormEvent) => {
    e.preventDefault();
    const q = new URLSearchParams();
    if (title.trim()) q.set("title", title.trim());
    if (location.trim()) q.set("location", location.trim());
    router.push(`/jobs${q.toString() ? `?${q}` : ""}`);
  };

  return (
    <section
      ref={sectionRef}
      className="relative overflow-hidden bg-gradient-to-b from-indigo-50 via-white to-white dark:from-slate-950 dark:via-slate-950 dark:to-slate-950 text-slate-900 dark:text-white"
    >
      {/* ---------- animated background ---------- */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="hh-orb absolute -top-32 -left-24 h-[28rem] w-[28rem] rounded-full bg-blue-400/30 dark:bg-blue-600/25 blur-3xl" />
        <div className="hh-orb absolute top-10 right-[-6rem] h-[30rem] w-[30rem] rounded-full bg-violet-400/30 dark:bg-violet-600/25 blur-3xl" style={{ animationDelay: "-6s" }} />
        <div className="hh-orb absolute bottom-[-8rem] left-1/3 h-[22rem] w-[22rem] rounded-full bg-indigo-400/25 dark:bg-indigo-500/20 blur-3xl" style={{ animationDelay: "-12s" }} />
        <div className="hh-grid-floor absolute inset-x-[-25%] bottom-[-5%] h-[50%] opacity-35 dark:opacity-25" />
      </div>

      <div className="container relative mx-auto px-5 pt-14 pb-20 md:pt-20 md:pb-28">
        <div className="grid items-center gap-10 lg:grid-cols-[1fr_1.15fr]">
          {/* ================= LEFT: copy + search ================= */}
          <div className="flex flex-col items-center text-center lg:items-start lg:text-left">
            <span className="animate-in fade-in slide-in-from-bottom-3 duration-700 inline-flex items-center gap-2 rounded-full border border-indigo-200 dark:border-indigo-500/30 bg-white/70 dark:bg-indigo-500/10 px-4 py-1.5 text-sm font-medium text-indigo-700 dark:text-indigo-300 backdrop-blur">
              <span className="relative flex h-2 w-2">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-indigo-500 opacity-75" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-indigo-500" />
              </span>
              <Sparkles size={14} /> AI-powered hiring · screening, assessments &amp; interviews
            </span>

            <h1 className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-150 fill-mode-both mt-6 text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl lg:text-[3.4rem] xl:text-6xl">
              Land your
              <span className="block [perspective:600px]">
                <span
                  key={wordIdx}
                  className="hh-word-in inline-block bg-gradient-to-r from-blue-600 via-indigo-500 to-violet-500 bg-clip-text pb-2 text-transparent drop-shadow-[0_8px_24px_rgba(99,102,241,0.35)]"
                >
                  {WORDS[wordIdx]}
                </span>
              </span>
              <span className="text-slate-800 dark:text-slate-100">with HireHeaven</span>
            </h1>

            <p className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-300 fill-mode-both mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">
              Apply in one click. Our AI matches your resume, runs a fair online assessment and
              books your interview automatically — so you hear back in days, not weeks.
            </p>

            {/* search */}
            <form
              onSubmit={onSearch}
              className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-500 fill-mode-both mt-8 w-full max-w-xl rounded-2xl border border-white/70 dark:border-white/10 bg-white/80 dark:bg-slate-900/70 p-2 shadow-[0_20px_60px_-15px_rgba(79,70,229,0.35)] backdrop-blur-xl"
            >
              <div className="flex flex-col gap-2 sm:flex-row">
                <label className="flex w-full sm:flex-1 items-center gap-2 rounded-xl px-3 h-12 shrink-0 bg-slate-50 dark:bg-slate-800/60">
                  <Search size={18} className="text-indigo-500 shrink-0" />
                  <input
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Job title or skill"
                    aria-label="Job title or skill"
                    className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                  />
                </label>
                <label className="flex items-center gap-2 rounded-xl px-3 h-12 bg-slate-50 dark:bg-slate-800/60 sm:w-40">
                  <MapPin size={18} className="text-indigo-500 shrink-0" />
                  <input
                    value={location}
                    onChange={(e) => setLocation(e.target.value)}
                    placeholder="Location"
                    aria-label="Location"
                    className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
                  />
                </label>
                <button
                  type="submit"
                  className="hh-shine h-12 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-6 font-semibold text-white shadow-lg shadow-indigo-500/30 transition hover:-translate-y-0.5 hover:shadow-xl hover:shadow-indigo-500/40 inline-flex items-center justify-center gap-2"
                >
                  Search <ArrowRight size={17} />
                </button>
              </div>
            </form>

            <div className="animate-in fade-in duration-700 delay-700 fill-mode-both mt-4 flex flex-wrap items-center justify-center gap-2 text-sm lg:justify-start">
              <span className="text-muted-foreground">Popular:</span>
              {POPULAR.map((p) => (
                <Link
                  key={p}
                  href={`/jobs?title=${encodeURIComponent(p.replace(" / ", " "))}`}
                  className="rounded-full border border-slate-200 dark:border-slate-700 bg-white/60 dark:bg-slate-900/60 px-3 py-1 text-slate-700 dark:text-slate-300 transition hover:-translate-y-0.5 hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-300"
                >
                  {p}
                </Link>
              ))}
            </div>

            {/* stats */}
            <div className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-700 fill-mode-both mt-10 grid w-full max-w-xl grid-cols-3 gap-3">
              {STATS.map((s) => (
                <div
                  key={s.label}
                  className="rounded-2xl border border-indigo-100 dark:border-white/10 bg-white/80 dark:bg-slate-900/50 px-4 py-3 text-center shadow-[0_10px_30px_-12px_rgba(79,70,229,0.25)] backdrop-blur transition hover:-translate-y-1 lg:text-left"
                >
                  <p className="text-2xl font-extrabold sm:text-3xl bg-gradient-to-r from-blue-600 to-violet-600 bg-clip-text text-transparent">
                    <CountUp value={s.value} suffix={s.suffix} />
                  </p>
                  <p className="text-xs text-muted-foreground sm:text-sm">{s.label}</p>
                </div>
              ))}
            </div>
          </div>

          {/* ================= RIGHT: full hero image ================= */}
          <div className="relative mx-auto mt-10 w-full max-w-[40rem] px-4 sm:px-8 lg:mt-0 lg:px-6">
            {/* soft brand glow behind everything */}
            <div
              aria-hidden
              className="absolute inset-x-10 inset-y-12 rounded-full bg-gradient-to-br from-blue-400/30 via-indigo-400/25 to-violet-400/30 blur-3xl"
            />

            <TiltCard max={6} glare={false} className="relative py-10 sm:py-12">
              {/* framed "stage" panel behind the image */}
              <div
                aria-hidden
                className="absolute inset-x-[6%] inset-y-[10%] -rotate-3 rounded-[2.5rem] border border-indigo-100 dark:border-white/10 bg-gradient-to-br from-indigo-50 via-white to-violet-50 dark:from-indigo-950/60 dark:via-slate-900/60 dark:to-violet-950/50 shadow-[0_30px_80px_-30px_rgba(79,70,229,0.35)]"
                style={{ transform: "translateZ(-50px) rotate(-3deg)" }}
              >
                <div
                  className="absolute inset-0 rounded-[2.5rem] opacity-60 dark:opacity-30"
                  style={{
                    backgroundImage: "radial-gradient(rgb(99 102 241 / 0.35) 1px, transparent 1px)",
                    backgroundSize: "18px 18px",
                    maskImage: "linear-gradient(135deg, black, transparent 70%)",
                  }}
                />
              </div>

              {/* slowly spinning dashed ring + sparkles */}
              <div
                aria-hidden
                className="absolute -right-2 top-0 h-28 w-28 rounded-full border-2 border-dashed border-indigo-300/70 dark:border-indigo-500/40 animate-[spin_24s_linear_infinite]"
                style={{ transform: "translateZ(-30px)" }}
              />
              <span aria-hidden className="hh-float absolute left-[8%] top-[4%] h-3 w-3 rounded-full bg-amber-400 shadow-[0_0_14px_rgba(251,191,36,0.9)]" style={{ "--z": "30px" } as React.CSSProperties} />
              <span aria-hidden className="hh-float absolute right-[30%] bottom-[3%] h-2.5 w-2.5 rounded-full bg-violet-500 shadow-[0_0_12px_rgba(139,92,246,0.9)]" style={{ "--z": "30px", animationDelay: "-2s" } as React.CSSProperties} />
              <Sparkles aria-hidden size={22} className="hh-float absolute left-[48%] top-[3%] text-indigo-400" style={{ "--z": "40px", animationDelay: "-4s" } as React.CSSProperties} />

              {/* the full original image — never cropped or covered in the middle */}
              <Image
                src="/hero-image1.webp"
                alt="Happy job seeker celebrating after finding a perfect job"
                width={1086}
                height={700}
                priority
                sizes="(min-width: 1024px) 50vw, 100vw"
                className="relative h-auto w-full select-none drop-shadow-[0_30px_40px_rgba(49,46,129,0.18)]"
                style={{ transform: "translateZ(0px)" }}
                draggable={false}
              />

              {/* ---- floating cards at the outer corners (empty space) ---- */}
              {/* top-left: AI match */}
              <CornerCard className="-left-3 top-0 sm:-left-6" z={70}>
                <div className="flex items-center gap-2.5">
                  <svg viewBox="0 0 44 44" className="h-10 w-10 -rotate-90 shrink-0">
                    <circle cx="22" cy="22" r="18" className="fill-none stroke-indigo-100 dark:stroke-slate-700" strokeWidth="5" />
                    <circle cx="22" cy="22" r="18" className="hh-ring fill-none stroke-indigo-600" strokeWidth="5" strokeLinecap="round" strokeDasharray="113" style={{ "--ring-from": "113", "--ring-to": "9", strokeDashoffset: 9 } as React.CSSProperties} />
                  </svg>
                  <div>
                    <p className="text-[10px] text-muted-foreground">AI resume match</p>
                    <p className="text-sm font-extrabold text-indigo-600 dark:text-indigo-400">92% match</p>
                  </div>
                </div>
              </CornerCard>

              {/* top-right: hired */}
              <CornerCard className="right-0 -top-1 sm:-right-4" z={100} delay="-2s">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-500 text-white shadow-lg shadow-emerald-500/40">
                    <BadgeCheck size={18} />
                  </span>
                  <div>
                    <p className="text-[10px] text-muted-foreground">Application status</p>
                    <p className="text-sm font-bold text-emerald-600 dark:text-emerald-400">Hired 🎉</p>
                  </div>
                </div>
              </CornerCard>

              {/* bottom-left: interview */}
              <CornerCard className="-left-3 bottom-0 hidden sm:block sm:-left-8" z={90} delay="-4s">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-violet-100 dark:bg-violet-500/20 text-violet-600 dark:text-violet-300">
                    <CalendarCheck size={17} />
                  </span>
                  <div>
                    <p className="text-[10px] text-muted-foreground">Interview scheduled</p>
                    <p className="text-sm font-bold">Fri · 10:00 AM</p>
                  </div>
                </div>
              </CornerCard>

              {/* bottom-right: assessment */}
              <CornerCard className="right-0 bottom-1 hidden sm:block sm:-right-6" z={60} delay="-1s">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-100 dark:bg-blue-500/20 text-blue-600 dark:text-blue-300">
                    <ClipboardCheck size={17} />
                  </span>
                  <div>
                    <p className="text-[10px] text-muted-foreground">Online assessment</p>
                    <p className="text-sm font-bold">
                      85/100 <span className="ml-1 rounded-full bg-emerald-100 dark:bg-emerald-500/20 px-1.5 py-0.5 text-[9px] font-bold text-emerald-700 dark:text-emerald-300">PASSED</span>
                    </p>
                  </div>
                </div>
              </CornerCard>
            </TiltCard>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Hero;
