"use client";
import { ArrowRight, CalendarCheck, CheckCircle2, LineChart, ScanSearch, ShieldCheck, Sparkles } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import React from "react";
import { SectionHeading } from "./marketing";
import TiltCard from "./tilt-card";

const features = [
  {
    icon: ScanSearch,
    title: "AI resume screening",
    text: "Every resume is matched to the job description in seconds — fair and consistent.",
    tone: "from-blue-500 to-indigo-600",
  },
  {
    icon: ShieldCheck,
    title: "Proctored assessments",
    text: "Camera-monitored online tests with MCQs and coding problems keep hiring honest.",
    tone: "from-violet-500 to-purple-600",
  },
  {
    icon: CalendarCheck,
    title: "Auto-scheduled interviews",
    text: "Pass the assessment and your interview is booked with a video link automatically.",
    tone: "from-emerald-500 to-teal-600",
  },
  {
    icon: LineChart,
    title: "Track every step",
    text: "See exactly where each application stands — from applied to hired.",
    tone: "from-amber-400 to-orange-500",
  },
];

const WhyChooseUs = () => {
  return (
    <section className="relative overflow-hidden py-16 md:py-24">
      <div aria-hidden className="pointer-events-none absolute inset-0">
        <div className="hh-orb absolute right-0 top-1/4 h-80 w-80 rounded-full bg-violet-300/20 dark:bg-violet-600/15 blur-3xl" />
      </div>
      <div className="container relative mx-auto px-4">
        <div className="grid items-center gap-14 lg:grid-cols-2">
          {/* ---------- text ---------- */}
          <div>
            <SectionHeading
              align="left"
              eyebrow="Why choose us"
              icon={Sparkles}
              title="The smarter way to"
              highlight="get hired"
              subtitle="HireHeaven connects ambitious job seekers with trusted employers — and automates the slow parts of hiring with AI."
            />

            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              {features.map(({ icon: Icon, title, text, tone }) => (
                <div
                  key={title}
                  className="group rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/80 dark:bg-slate-900/70 p-4 backdrop-blur transition hover:-translate-y-1 hover:border-indigo-300 hover:shadow-[0_18px_40px_-20px_rgba(79,70,229,0.5)]"
                >
                  <span className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br ${tone} text-white shadow-md transition-transform group-hover:scale-110`}>
                    <Icon size={19} />
                  </span>
                  <h3 className="mt-3 font-bold">{title}</h3>
                  <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{text}</p>
                </div>
              ))}
            </div>

            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                href="/jobs"
                className="hh-shine inline-flex h-12 items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-7 font-semibold text-white shadow-lg shadow-indigo-500/30 transition hover:-translate-y-0.5"
              >
                Browse jobs <ArrowRight size={17} />
              </Link>
              <Link
                href="/about"
                className="inline-flex h-12 items-center rounded-xl border border-slate-200 dark:border-white/10 bg-white/70 dark:bg-slate-900/60 px-6 font-semibold transition hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-300"
              >
                Learn more
              </Link>
            </div>
          </div>

          {/* ---------- image ---------- */}
          <div className="relative mx-auto w-full max-w-xl px-4 sm:px-8">
            <div aria-hidden className="absolute inset-x-10 inset-y-10 rounded-full bg-gradient-to-br from-blue-400/30 to-violet-400/30 blur-3xl" />
            <TiltCard max={6} glare={false} className="relative py-8">
              <div
                aria-hidden
                className="absolute inset-x-[4%] inset-y-[2%] rounded-[2.5rem] border border-indigo-100 dark:border-white/10 bg-gradient-to-br from-indigo-50 to-violet-50 dark:from-indigo-950/60 dark:to-violet-950/40"
                style={{ transform: "translateZ(-40px) rotate(3deg)" }}
              />
              <div className="relative overflow-hidden rounded-[2rem] border-4 border-white dark:border-slate-800 shadow-[0_30px_70px_-25px_rgba(49,46,129,0.5)]">
                <Image
                  src="/banner-3.webp"
                  alt="Recruiters and candidates collaborating"
                  width={700}
                  height={599}
                  className="h-auto w-full object-cover"
                />
              </div>

              <div
                className="hh-float absolute -left-2 top-4 rounded-2xl border border-white/80 dark:border-white/10 bg-white/95 dark:bg-slate-900/95 px-3.5 py-2.5 shadow-[0_18px_40px_-14px_rgba(79,70,229,0.45)] sm:-left-6"
                style={{ "--z": "70px" } as React.CSSProperties}
              >
                <p className="flex items-center gap-2 text-sm font-bold">
                  <ScanSearch size={16} className="text-indigo-600" /> Resume screened by AI
                </p>
              </div>
              <div
                className="hh-float absolute -right-2 bottom-2 rounded-2xl border border-white/80 dark:border-white/10 bg-white/95 dark:bg-slate-900/95 px-3.5 py-2.5 shadow-[0_18px_40px_-14px_rgba(16,185,129,0.45)] sm:-right-6"
                style={{ "--z": "90px", animationDelay: "-3s" } as React.CSSProperties}
              >
                <p className="flex items-center gap-2 text-sm font-bold">
                  <CheckCircle2 size={16} className="text-emerald-500" /> Interview booked automatically
                </p>
              </div>
            </TiltCard>
          </div>
        </div>
      </div>
    </section>
  );
};

export default WhyChooseUs;
