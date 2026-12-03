"use client";

import { Job } from "@/type";
import { job_service } from "@/context/AppContext";
import axios from "axios";
import TiltCard from "./tilt-card";
import {
  ArrowUpRight,
  BarChart3,
  Brain,
  Briefcase,
  Compass,
  ChevronLeft,
  ChevronRight,
  Cpu,
  FlaskConical,
  Laptop2,
  UserCog,
} from "lucide-react";
import Link from "next/link";
import React, { useCallback, useEffect, useRef, useState } from "react";

// `tone` = gradient for the 3D icon tile + glow colour for each category
const categories = [
  {
    title: "Business Management",
    icon: Briefcase,
    keywords: ["business", "management", "manager"],
    tone: "from-amber-400 to-orange-500",
    glow: "rgba(249,115,22,0.45)",
  },
  {
    title: "Admin",
    icon: UserCog,
    keywords: ["admin"],
    tone: "from-sky-400 to-blue-600",
    glow: "rgba(37,99,235,0.45)",
  },
  {
    title: "Information Technology",
    icon: Laptop2,
    keywords: ["information technology", "it "],
    tone: "from-cyan-400 to-teal-500",
    glow: "rgba(20,184,166,0.45)",
  },
  {
    title: "Software & Web Development",
    icon: FlaskConical,
    keywords: ["software", "web", "developer", "development"],
    tone: "from-indigo-500 to-violet-600",
    glow: "rgba(124,58,237,0.45)",
  },
  {
    title: "Electronics Technician",
    icon: Cpu,
    keywords: ["electronics", "technician"],
    tone: "from-rose-400 to-pink-600",
    glow: "rgba(219,39,119,0.45)",
  },
  {
    title: "AIML",
    icon: Brain,
    keywords: ["ai", "ml", "machine learning", "artificial intelligence"],
    tone: "from-fuchsia-500 to-purple-600",
    glow: "rgba(168,85,247,0.45)",
  },
  {
    title: "Data Science",
    icon: BarChart3,
    keywords: ["data science", "data scientist", "data analyst"],
    tone: "from-emerald-400 to-green-600",
    glow: "rgba(22,163,74,0.45)",
  },
];

const N = categories.length;
// Three copies of the list let the carousel loop forever: we always sit in
// the middle copy and silently jump back when we drift into an outer one.
const loopItems = [...categories, ...categories, ...categories];
const GAP = 24; // must match gap-6
const AUTOPLAY_MS = 3000;

const JobCategories = () => {
  const [jobs, setJobs] = useState<Job[]>([]);

  const [index, setIndex] = useState(N); // start at first card of middle copy
  const [animate, setAnimate] = useState(true);
  const [step, setStep] = useState(0); // card width + gap, in px
  const [dragOffset, setDragOffset] = useState(0);
  const [paused, setPaused] = useState(false);

  const firstCardRef = useRef<HTMLAnchorElement>(null);
  const drag = useRef({ active: false, startX: 0, moved: false });

  useEffect(() => {
    const fetchJobs = async () => {
      try {
        const { data } = await axios.get(`${job_service}/api/job/all`);
        setJobs(data);
      } catch (error) {
        console.log(error);
      }
    };
    fetchJobs();
  }, []);

  // Measure one card so movement always matches the real card width
  useEffect(() => {
    const measure = () => {
      if (firstCardRef.current) {
        setStep(firstCardRef.current.offsetWidth + GAP);
      }
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, []);

  const getCount = (keywords: string[]) =>
    jobs.filter((job) => {
      const text = `${job.role} ${job.title}`.toLowerCase();
      return keywords.some((keyword) => text.includes(keyword));
    }).length;

  const go = useCallback((delta: number) => {
    setAnimate(true);
    setIndex((i) => i + delta);
  }, []);

  // After sliding into an outer copy, jump (without animation) to the
  // matching card in the middle copy so the loop never runs out.
  const handleTransitionEnd = (e: React.TransitionEvent) => {
    // Ignore transitions bubbling up from the cards' own hover effects
    if (e.target !== e.currentTarget) return;
    if (index >= 2 * N || index < N) {
      setAnimate(false);
      setIndex((i) => ((i % N) + N) % N + N);
    }
  };

  // Re-enable animation on the frame after a silent jump
  useEffect(() => {
    if (!animate) {
      const id = requestAnimationFrame(() =>
        requestAnimationFrame(() => setAnimate(true))
      );
      return () => cancelAnimationFrame(id);
    }
  }, [animate]);

  // Autoplay: always runs, pauses only while the user is dragging.
  // Restarts the timer after every move so a manual click doesn't get
  // followed by an immediate auto-slide.
  const [tabHidden, setTabHidden] = useState(false);
  useEffect(() => {
    const onVis = () => setTabHidden(document.hidden);
    document.addEventListener("visibilitychange", onVis);
    return () => document.removeEventListener("visibilitychange", onVis);
  }, []);

  useEffect(() => {
    if (paused || tabHidden) return;
    const id = setTimeout(() => go(1), AUTOPLAY_MS);
    return () => clearTimeout(id);
  }, [paused, tabHidden, go, index]);

  /* ---------------- drag / swipe ---------------- */
  const onPointerDown = (e: React.PointerEvent) => {
    drag.current = { active: true, startX: e.clientX, moved: false };
    setPaused(true);
    setAnimate(false);
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!drag.current.active) return;
    const dx = e.clientX - drag.current.startX;
    if (Math.abs(dx) > 5 && !drag.current.moved) {
      drag.current.moved = true;
      (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    }
    setDragOffset(dx);
  };

  const endDrag = (e: React.PointerEvent) => {
    if (!drag.current.active) return;
    drag.current.active = false;
    const dx = e.clientX - drag.current.startX;
    setDragOffset(0);
    setAnimate(true);
    if (step && Math.abs(dx) > step / 5) {
      // Move by however many cards were dragged (at least one)
      const cards = Math.max(1, Math.round(Math.abs(dx) / step));
      setIndex((i) => i + (dx < 0 ? cards : -cards));
    }
    setPaused(false);
  };

  // Don't open a category link if the user was dragging
  const onClickCapture = (e: React.MouseEvent) => {
    if (drag.current.moved) {
      e.preventDefault();
      e.stopPropagation();
      drag.current.moved = false;
    }
  };

  const activeDot = ((index % N) + N) % N;

  return (
    <section className="relative overflow-hidden py-16 md:py-24">
      {/* soft background mesh */}
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="absolute inset-0 bg-gradient-to-b from-white via-indigo-50/60 to-white dark:from-slate-950 dark:via-indigo-950/20 dark:to-slate-950" />
        <div className="hh-orb absolute -left-20 top-10 h-72 w-72 rounded-full bg-blue-300/25 dark:bg-blue-600/15 blur-3xl" />
        <div className="hh-orb absolute right-0 top-1/4 h-72 w-72 rounded-full bg-violet-300/25 dark:bg-violet-600/15 blur-3xl" style={{ animationDelay: "-8s" }} />
        <div
          className="absolute inset-0 opacity-[0.35] dark:opacity-20"
          style={{
            backgroundImage: "radial-gradient(rgb(99 102 241 / 0.25) 1px, transparent 1px)",
            backgroundSize: "22px 22px",
            maskImage: "radial-gradient(ellipse at center, black 30%, transparent 75%)",
          }}
        />
      </div>

      <div className="container relative mx-auto px-4">
        <div className="text-center mb-10">
          <span className="inline-flex items-center gap-2 rounded-full border border-indigo-200 dark:border-indigo-500/30 bg-white/70 dark:bg-indigo-500/10 px-4 py-1.5 text-sm font-semibold uppercase tracking-wider text-indigo-700 dark:text-indigo-300 backdrop-blur">
            <Compass size={15} /> Find your path
          </span>
          <h2 className="mt-4 text-3xl md:text-5xl font-extrabold tracking-tight">
            Browse jobs by{" "}
            <span className="bg-gradient-to-r from-blue-600 via-indigo-500 to-violet-500 bg-clip-text text-transparent">
              category
            </span>
          </h2>
          <p className="mt-3 text-muted-foreground max-w-xl mx-auto">
            Explore roles across top industries — drag, swipe or use the arrows.
          </p>
        </div>

        <div
          className="relative px-6 md:px-12"
          role="region"
          aria-roledescription="carousel"
          aria-label="Job categories"
        >
          <button
            onClick={() => go(-1)}
            aria-label="Previous category"
            className="absolute left-0 top-1/2 -translate-y-1/2 z-10 h-10 w-10 rounded-full bg-background border shadow-md flex items-center justify-center hover:bg-accent hover:scale-105 transition"
          >
            <ChevronLeft size={20} />
          </button>

          {/* Viewport */}
          <div className="overflow-hidden py-10 -my-6">
            <div
              className="flex gap-6 select-none touch-pan-y cursor-grab active:cursor-grabbing"
              style={{
                transform: `translateX(${-index * step + dragOffset}px)`,
                transition: animate
                  ? "transform 500ms cubic-bezier(0.22, 1, 0.36, 1)"
                  : "none",
                visibility: step ? "visible" : "hidden",
              }}
              onTransitionEnd={handleTransitionEnd}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={endDrag}
              onPointerCancel={endDrag}
              onPointerLeave={endDrag}
              onClickCapture={onClickCapture}
            >
              {loopItems.map(({ title, icon: Icon, keywords, tone, glow }, i) => {
                const count = getCount(keywords);
                return (
                  <Link
                    key={`${title}-${i}`}
                    ref={i === 0 ? firstCardRef : undefined}
                    href={`/jobs?title=${encodeURIComponent(keywords[0])}`}
                    draggable={false}
                    tabIndex={i >= N && i < 2 * N ? 0 : -1}
                    aria-hidden={i < N || i >= 2 * N}
                    className="group block shrink-0 w-64 sm:w-72 outline-none"
                    style={{ "--glow": glow } as React.CSSProperties}
                  >
                    <TiltCard
                      max={12}
                      className="h-full rounded-3xl p-[1.5px] bg-gradient-to-br from-slate-200 to-slate-100 dark:from-slate-800 dark:to-slate-900 transition-shadow duration-300 group-hover:bg-none group-hover:shadow-[0_30px_60px_-15px_var(--glow)] group-focus-visible:ring-2 group-focus-visible:ring-indigo-500"
                    >
                      {/* animated gradient border on hover */}
                      <span
                        aria-hidden
                        className={`absolute inset-0 rounded-3xl bg-gradient-to-br ${tone} opacity-0 transition-opacity duration-300 group-hover:opacity-100`}
                      />
                      <div className="relative h-full rounded-[calc(1.5rem-1.5px)] bg-white/90 dark:bg-slate-900/90 backdrop-blur px-7 pt-8 pb-7 text-center [transform-style:preserve-3d]">
                        {/* 3D icon tile that pops toward the viewer */}
                        <div
                          className="relative mx-auto h-20 w-20 transition-transform duration-300 [transform:translateZ(25px)] group-hover:[transform:translateZ(55px)]"
                        >
                          <div
                            className={`absolute inset-0 translate-y-2 rounded-2xl bg-gradient-to-br ${tone} opacity-40 blur-md transition-all duration-300 group-hover:translate-y-4 group-hover:opacity-70`}
                          />
                          <div
                            className={`relative flex h-full w-full items-center justify-center rounded-2xl bg-gradient-to-br ${tone} shadow-[inset_0_-6px_12px_rgba(0,0,0,0.18),inset_0_4px_10px_rgba(255,255,255,0.45)] transition-transform duration-300 group-hover:rotate-[-6deg] group-hover:scale-110`}
                          >
                            <Icon size={34} className="text-white drop-shadow-md" />
                          </div>
                        </div>

                        <h3
                          className="mt-6 font-bold leading-snug text-lg min-h-[3.5rem] flex items-center justify-center"
                          style={{ transform: "translateZ(18px)" }}
                        >
                          {title}
                        </h3>

                        <div
                          className="mt-3 flex items-center justify-center gap-2"
                          style={{ transform: "translateZ(12px)" }}
                        >
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 dark:bg-slate-800 px-3 py-1 text-sm font-semibold text-slate-700 dark:text-slate-200">
                            <Briefcase size={14} /> {count} {count === 1 ? "Job" : "Jobs"}
                          </span>
                          <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 dark:bg-slate-800 text-slate-500 transition-all duration-300 group-hover:bg-indigo-600 group-hover:text-white group-hover:translate-x-1">
                            <ArrowUpRight size={15} />
                          </span>
                        </div>
                      </div>
                    </TiltCard>
                  </Link>
                );
              })}
            </div>
          </div>

          <button
            onClick={() => go(1)}
            aria-label="Next category"
            className="absolute right-0 top-1/2 -translate-y-1/2 z-10 h-10 w-10 rounded-full bg-background border shadow-md flex items-center justify-center hover:bg-accent hover:scale-105 transition"
          >
            <ChevronRight size={20} />
          </button>
        </div>

        {/* Dots */}
        <div className="mt-6 flex justify-center gap-2">
          {categories.map((c, i) => (
            <button
              key={c.title}
              onClick={() => {
                setAnimate(true);
                setIndex(N + i);
              }}
              aria-label={`Go to ${c.title}`}
              aria-current={activeDot === i}
              className={`h-2 rounded-full transition-all duration-300 ${
                activeDot === i
                  ? "w-6 bg-blue-600"
                  : "w-2 bg-blue-200 dark:bg-blue-900 hover:bg-blue-400"
              }`}
            />
          ))}
        </div>
      </div>
    </section>
  );
};

export default JobCategories;
