"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import TiltCard from "@/components/tilt-card";
import { FeatureGrid, GradientButton, SectionHeading, StepsTimeline } from "@/components/marketing";
import {
  ArrowRight,
  Briefcase,
  BrainCircuit,
  Building2,
  CalendarCheck,
  Camera,
  CheckCircle2,
  ClipboardCheck,
  Code2,
  Compass,
  DollarSign,
  FileSearch,
  Heart,
  Lightbulb,
  Map,
  Mic,
  Quote,
  Rocket,
  ScanSearch,
  Scale,
  Send,
  ShieldCheck,
  Sparkles,
  Target,
  Trophy,
  UserPlus,
  Users,
  Zap,
} from "lucide-react";

/* ---------------------------------------------------------------- data */

const pipeline = [
  { icon: Send, label: "Applied", note: "One-click apply", tone: "from-slate-500 to-slate-600" },
  { icon: ScanSearch, label: "AI screened", note: "Resume matched to the role", tone: "from-blue-500 to-indigo-600" },
  { icon: ClipboardCheck, label: "Assessment", note: "MCQ + aptitude + 2 DSA", tone: "from-violet-500 to-purple-600" },
  { icon: CalendarCheck, label: "Interview", note: "Auto-scheduled with a link", tone: "from-amber-400 to-orange-500" },
  { icon: Trophy, label: "Hired", note: "Offer & status update", tone: "from-emerald-500 to-teal-600" },
];

// Facts about how the platform works (not usage numbers).
const facts = [
  { value: 5, suffix: "", label: "hiring stages, fully automated" },
  { value: 3, suffix: "", label: "proctoring warnings before an OA ends" },
  { value: 2, suffix: "", label: "live-coded DSA problems per assessment" },
  { value: 0, suffix: "", label: "manual emails a recruiter has to send" },
];

const values = [
  { icon: Scale, title: "Fair by design", description: "Every candidate is screened against the same job description and graded the same way.", tone: "from-blue-500 to-indigo-600" },
  { icon: Zap, title: "Fast feedback", description: "Candidates hear back at each stage automatically — no more applying into a void.", tone: "from-amber-400 to-orange-500" },
  { icon: ShieldCheck, title: "Integrity first", description: "Camera and tab monitoring keep online assessments honest for everyone.", tone: "from-emerald-500 to-teal-600" },
  { icon: Heart, title: "Human at the core", description: "AI does the busywork so recruiters can spend their time talking to people.", tone: "from-pink-500 to-rose-600" },
];

const seekerPerks = [
  "AI resume score with fixes you can apply today",
  "Career paths and a learning roadmap from your skills",
  "Track every application from applied to hired",
  "Assessment and interview details straight to your inbox",
];
const recruiterPerks = [
  "AI shortlists applicants against your job description",
  "Auto-generated, proctored assessments with auto-grading",
  "Interviews booked into open slots with a meeting link",
  "Reschedule in one click — the candidate is emailed for you",
];

const steps = [
  { icon: UserPlus, title: "Create your profile", description: "Add your skills and upload your resume once." },
  { icon: FileSearch, title: "Polish your resume", description: "Use the AI analyzer to beat applicant tracking systems." },
  { icon: Code2, title: "Prove your skills", description: "Take a fair, proctored assessment for the roles you apply to." },
  { icon: Rocket, title: "Get hired", description: "Interview, receive your offer and watch your status update live." },
];

const liveNow = [
  { icon: FileSearch, title: "AI Resume Analyzer" },
  { icon: Compass, title: "AI Career Guidance" },
  { icon: ScanSearch, title: "AI resume screening" },
  { icon: Camera, title: "Proctored assessments" },
  { icon: CalendarCheck, title: "Auto-scheduled interviews" },
];
const comingNext = [
  { icon: BrainCircuit, title: "AI career coach" },
  { icon: Mic, title: "Interview simulator" },
  { icon: DollarSign, title: "Salary insights" },
  { icon: Building2, title: "Company insights" },
  { icon: Map, title: "Learning path generator" },
];

/* ------------------------------------------------------------ helpers */

const CountUp = ({ value, suffix }: { value: number; suffix: string }) => {
  const [count, setCount] = useState(0);
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const node = ref.current;
    if (!node) return;
    let done = false;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting || done) return;
        done = true;
        const start = performance.now();
        const tick = (now: number) => {
          const p = Math.min((now - start) / 1200, 1);
          setCount(Math.round(p * value));
          if (p < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      },
      { threshold: 0.4 }
    );
    io.observe(node);
    return () => io.disconnect();
  }, [value]);
  return (
    <span ref={ref}>
      {count}
      {suffix}
    </span>
  );
};

/** Animated hiring pipeline card used in the hero. */
const PipelineCard = () => {
  const [active, setActive] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setActive((a) => (a + 1) % pipeline.length), 1800);
    return () => clearInterval(id);
  }, []);
  return (
    <TiltCard max={8} glare={false} className="relative py-10">
      <div aria-hidden className="absolute inset-6 rounded-full bg-gradient-to-br from-blue-500/40 to-violet-500/40 blur-3xl" />
      <div className="relative rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-slate-900 p-6 shadow-[0_40px_80px_-30px_rgba(49,46,129,0.55)]">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-wide text-muted-foreground">Candidate journey</p>
            <p className="text-sm font-semibold">Frontend Developer</p>
          </div>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 dark:bg-indigo-500/15 px-2.5 py-1 text-xs font-bold text-indigo-700 dark:text-indigo-300">
            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-indigo-500" /> Live
          </span>
        </div>
        <ol className="relative mt-5 space-y-2.5">
          <span aria-hidden className="absolute left-5 top-5 bottom-5 w-0.5 bg-slate-100 dark:bg-white/10" />
          <span
            aria-hidden
            className="absolute left-5 top-5 w-0.5 bg-gradient-to-b from-blue-500 to-emerald-500 transition-all duration-700"
            style={{ height: `calc(${(active / (pipeline.length - 1)) * 100}% - ${(active / (pipeline.length - 1)) * 40}px)` }}
          />
          {pipeline.map(({ icon: Icon, label, note, tone }, i) => {
            const done = i < active;
            const current = i === active;
            return (
              <li
                key={label}
                className={`relative flex items-center gap-3 rounded-2xl p-2 transition-all duration-500 ${
                  current ? "bg-indigo-50 dark:bg-indigo-500/10 translate-x-1" : ""
                }`}
              >
                <span
                  className={`relative z-10 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br text-white shadow transition-all duration-500 ${tone} ${
                    done || current ? "opacity-100" : "opacity-35 grayscale"
                  } ${current ? "scale-110" : ""}`}
                >
                  <Icon size={18} />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">{label}</p>
                  <p className="truncate text-xs text-muted-foreground">{note}</p>
                </div>
                {done && <CheckCircle2 size={18} className="shrink-0 text-emerald-500" />}
              </li>
            );
          })}
        </ol>
      </div>
      <div
        className="hh-float absolute -right-4 -top-6 w-48 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/95 dark:bg-slate-900/95 p-3.5 shadow-xl sm:-right-10"
        style={{ "--z": "100px" } as React.CSSProperties}
      >
        <p className="flex items-center gap-1.5 text-xs font-bold">
          <Sparkles size={13} className="text-indigo-500" /> AI match
        </p>
        <p className="mt-1 text-[11px] text-muted-foreground">Resume fits 8 of 10 required skills</p>
      </div>
      <div
        className="hh-float absolute -left-4 bottom-0 w-48 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/95 dark:bg-slate-900/95 p-3.5 shadow-xl sm:-left-10"
        style={{ "--z": "70px", animationDelay: "-3s" } as React.CSSProperties}
      >
        <p className="flex items-center gap-1.5 text-xs font-bold">
          <CalendarCheck size={13} className="text-emerald-500" /> Interview booked
        </p>
        <p className="mt-1 text-[11px] text-muted-foreground">Email with date, time & link sent</p>
      </div>
    </TiltCard>
  );
};

/* --------------------------------------------------------------- page */

const About = () => {
  return (
    <div className="min-h-screen overflow-hidden">
      {/* 1. Hero */}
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
                <Sparkles size={14} /> About HireHeaven
              </span>
              <h1 className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-150 fill-mode-both mt-6 text-4xl font-extrabold leading-[1.08] tracking-tight sm:text-5xl lg:text-6xl">
                Hiring that moves
                <span className="block bg-gradient-to-r from-blue-600 via-indigo-500 to-violet-500 bg-clip-text pb-2 text-transparent">
                  at the speed of talent.
                </span>
              </h1>
              <p className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-300 fill-mode-both mt-5 max-w-xl text-lg leading-relaxed text-muted-foreground">
                HireHeaven connects job seekers and recruiters through one AI-powered pipeline — from the first
                application to the final offer, with every step automated, fair and transparent.
              </p>
              <div className="animate-in fade-in slide-in-from-bottom-4 duration-700 delay-500 fill-mode-both mt-8 flex flex-wrap items-center justify-center gap-3 lg:justify-start">
                <Link href="/register">
                  <GradientButton>
                    Get started free <ArrowRight size={18} />
                  </GradientButton>
                </Link>
                <button
                  onClick={() => document.getElementById("story")?.scrollIntoView({ behavior: "smooth" })}
                  className="inline-flex h-12 items-center gap-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white/70 dark:bg-slate-900/60 px-6 font-semibold transition hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-300"
                >
                  Our story
                </button>
              </div>
              <div className="mt-8 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-sm text-muted-foreground lg:justify-start">
                {["AI-powered screening", "Proctored assessments", "Auto-scheduled interviews"].map((t) => (
                  <span key={t} className="inline-flex items-center gap-1.5">
                    <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" /> {t}
                  </span>
                ))}
              </div>
            </div>
            <div className="relative mx-auto w-full max-w-md px-6 lg:max-w-lg">
              <PipelineCard />
            </div>
          </div>
        </div>
      </section>

      {/* 2. Story */}
      <section id="story" className="relative py-16 md:py-24">
        <div className="container mx-auto grid items-center gap-12 px-4 lg:grid-cols-2">
          <div className="relative">
            <div aria-hidden className="absolute -inset-4 rounded-[2rem] bg-gradient-to-br from-blue-500/25 to-violet-500/25 blur-2xl" />
            <div className="relative overflow-hidden rounded-[2rem] border border-white/40 dark:border-white/10 shadow-2xl">
              <Image
                src="/about.jpg"
                alt="A desk with a laptop, coffee and notes"
                width={1200}
                height={800}
                sizes="(min-width: 1024px) 50vw, 100vw"
                className="aspect-[4/3] w-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/20 to-transparent" />
              <div className="absolute inset-x-0 bottom-0 p-6 text-white md:p-8">
                <Quote size={28} className="text-indigo-300" />
                <p className="mt-2 text-lg font-semibold leading-snug md:text-xl">
                  Great people shouldn&apos;t get lost in a pile of resumes — and recruiters shouldn&apos;t spend their
                  week sending emails.
                </p>
              </div>
            </div>
          </div>

          <div>
            <SectionHeading align="left" eyebrow="Our story" icon={Lightbulb} title="Why we built" highlight="HireHeaven" />
            <div className="mt-5 space-y-4 text-muted-foreground md:text-lg">
              <p>
                Traditional hiring is slow. Candidates apply and hear nothing back for weeks. Recruiters drown in
                applications, then lose days coordinating tests and interviews by hand.
              </p>
              <p>
                We built HireHeaven to fix both sides at once: AI reads every resume against the job, a proctored
                assessment measures real skill, and interviews are booked automatically — with everyone kept in the
                loop by email at each step.
              </p>
            </div>
            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              {[
                { icon: Target, title: "Our mission", text: "Bridge the gap between talent and opportunity with AI." },
                { icon: Rocket, title: "Our vision", text: "Every job seeker gets fast, fair and personal career growth." },
              ].map(({ icon: Icon, title, text }) => (
                <div key={title} className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/80 dark:bg-slate-900/70 p-5">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 text-white shadow">
                    <Icon size={18} />
                  </span>
                  <h3 className="mt-3 font-bold">{title}</h3>
                  <p className="mt-1 text-sm text-muted-foreground">{text}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 3. Facts band */}
      <section className="px-4">
        <div className="container relative mx-auto overflow-hidden rounded-[2rem] bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-700 px-6 py-12 text-white shadow-[0_40px_80px_-40px_rgba(79,70,229,0.7)] md:px-12 md:py-14">
          <div aria-hidden className="pointer-events-none absolute -right-20 -top-20 h-72 w-72 rounded-full bg-white/10 blur-2xl" />
          <div aria-hidden className="pointer-events-none absolute -bottom-24 -left-16 h-72 w-72 rounded-full bg-fuchsia-400/20 blur-3xl" />
          <p className="relative text-center text-sm font-semibold uppercase tracking-wider text-white/70">How HireHeaven works, by the numbers</p>
          <div className="relative mt-8 grid grid-cols-2 gap-8 lg:grid-cols-4">
            {facts.map((f) => (
              <div key={f.label} className="text-center">
                <p className="text-5xl font-extrabold tracking-tight md:text-6xl">
                  <CountUp value={f.value} suffix={f.suffix} />
                </p>
                <p className="mx-auto mt-2 max-w-[12rem] text-sm text-white/80">{f.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 4. Two sides */}
      <section className="py-16 md:py-24">
        <div className="container mx-auto px-4">
          <SectionHeading eyebrow="Built for both sides" icon={Users} title="One platform," highlight="two superpowers" subtitle="Whether you're looking for your next role or your next hire, HireHeaven does the heavy lifting." />
          <div className="mx-auto mt-12 grid max-w-5xl gap-6 md:grid-cols-2">
            {[
              { icon: Briefcase, title: "For job seekers", perks: seekerPerks, tone: "from-blue-600 to-indigo-600", href: "/jobs", cta: "Browse jobs" },
              { icon: Building2, title: "For recruiters", perks: recruiterPerks, tone: "from-violet-600 to-fuchsia-600", href: "/register", cta: "Start hiring" },
            ].map(({ icon: Icon, title, perks, tone, href, cta }) => (
              <TiltCard
                key={title}
                max={6}
                className="group relative overflow-hidden rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-slate-900/70 p-7 backdrop-blur hover:shadow-[0_30px_60px_-30px_rgba(79,70,229,0.55)]"
              >
                <div aria-hidden className={`absolute -right-16 -top-16 h-44 w-44 rounded-full bg-gradient-to-br ${tone} opacity-15 blur-2xl transition-opacity group-hover:opacity-30`} />
                <span className={`relative flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br ${tone} text-white shadow-lg [transform:translateZ(30px)]`}>
                  <Icon size={26} />
                </span>
                <h3 className="relative mt-5 text-2xl font-extrabold">{title}</h3>
                <ul className="relative mt-4 space-y-3">
                  {perks.map((p) => (
                    <li key={p} className="flex items-start gap-2.5 text-sm">
                      <CheckCircle2 size={18} className="mt-0.5 shrink-0 text-emerald-500" />
                      <span>{p}</span>
                    </li>
                  ))}
                </ul>
                <Link
                  href={href}
                  className="relative mt-6 inline-flex items-center gap-1.5 font-semibold text-indigo-600 dark:text-indigo-300 hover:gap-2.5 transition-all"
                >
                  {cta} <ArrowRight size={16} />
                </Link>
              </TiltCard>
            ))}
          </div>
        </div>
      </section>

      {/* 5. How it works */}
      <section className="relative pb-16 md:pb-24">
        <div className="container mx-auto px-4">
          <SectionHeading eyebrow="Your journey" icon={Rocket} title="From sign-up to" highlight="signed offer" />
          <div className="mt-14">
            <StepsTimeline steps={steps} />
          </div>
        </div>
      </section>

      {/* 6. Values */}
      <section className="relative pb-16 md:pb-24">
        <div className="container mx-auto px-4">
          <SectionHeading eyebrow="What we stand for" icon={Heart} title="Our" highlight="values" />
          <div className="mt-12">
            <FeatureGrid features={values} />
          </div>
        </div>
      </section>

      {/* 7. Roadmap */}
      <section className="relative pb-16 md:pb-24">
        <div className="container mx-auto px-4">
          <SectionHeading eyebrow="Product roadmap" icon={Map} title="Live today," highlight="building tomorrow" />
          <div className="mx-auto mt-12 grid max-w-5xl gap-6 md:grid-cols-2">
            <div className="rounded-3xl border border-emerald-200 dark:border-emerald-500/20 bg-emerald-50/60 dark:bg-emerald-500/5 p-6">
              <p className="inline-flex items-center gap-2 rounded-full bg-emerald-500 px-3 py-1 text-xs font-bold uppercase tracking-wide text-white">
                <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-white" /> Live now
              </p>
              <ul className="mt-5 space-y-3">
                {liveNow.map(({ icon: Icon, title }) => (
                  <li key={title} className="flex items-center gap-3 rounded-2xl bg-white dark:bg-slate-900 p-3 shadow-sm">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-100 dark:bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                      <Icon size={17} />
                    </span>
                    <span className="font-medium">{title}</span>
                    <CheckCircle2 size={18} className="ml-auto text-emerald-500" />
                  </li>
                ))}
              </ul>
            </div>
            <div className="rounded-3xl border border-dashed border-indigo-300 dark:border-indigo-500/30 bg-indigo-50/50 dark:bg-indigo-500/5 p-6">
              <p className="inline-flex items-center gap-2 rounded-full bg-indigo-600 px-3 py-1 text-xs font-bold uppercase tracking-wide text-white">
                <Sparkles size={12} /> Coming next
              </p>
              <ul className="mt-5 space-y-3">
                {comingNext.map(({ icon: Icon, title }) => (
                  <li key={title} className="flex items-center gap-3 rounded-2xl bg-white/70 dark:bg-slate-900/60 p-3">
                    <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-100 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-300">
                      <Icon size={17} />
                    </span>
                    <span className="font-medium">{title}</span>
                    <span className="ml-auto rounded-full bg-indigo-100 dark:bg-indigo-500/15 px-2 py-0.5 text-[11px] font-semibold text-indigo-600 dark:text-indigo-300">
                      Soon
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* 8. CTA */}
      <section className="px-4 pb-20 md:pb-28">
        <div className="container relative mx-auto overflow-hidden rounded-[2rem] border border-slate-200/80 dark:border-white/10 bg-white dark:bg-slate-900 px-6 py-14 text-center shadow-xl md:py-16">
          <div aria-hidden className="pointer-events-none absolute inset-0">
            <div className="hh-orb absolute -left-20 -top-24 h-72 w-72 rounded-full bg-blue-400/25 blur-3xl" />
            <div className="hh-orb absolute -bottom-24 -right-20 h-72 w-72 rounded-full bg-violet-400/25 blur-3xl" style={{ animationDelay: "-5s" }} />
          </div>
          <div className="relative mx-auto max-w-2xl">
            <span className="inline-flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-violet-600 text-white shadow-lg">
              <Rocket size={24} />
            </span>
            <h2 className="mt-5 text-3xl font-extrabold tracking-tight md:text-5xl">
              Ready to take the{" "}
              <span className="bg-gradient-to-r from-blue-600 via-indigo-500 to-violet-500 bg-clip-text text-transparent">next step?</span>
            </h2>
            <p className="mt-3 text-muted-foreground md:text-lg">Free to join. Your data stays secure. Your next role is waiting.</p>
            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link href="/resume-analyzer">
                <GradientButton>
                  <FileSearch size={18} /> Analyze resume
                </GradientButton>
              </Link>
              <Link
                href="/career-guide"
                className="inline-flex h-12 items-center gap-2 rounded-xl border border-slate-200 dark:border-white/10 px-6 font-semibold transition hover:border-violet-400 hover:text-violet-600 dark:hover:text-violet-300"
              >
                <Compass size={18} /> Explore careers
              </Link>
              <Link
                href="/jobs"
                className="inline-flex h-12 items-center gap-2 rounded-xl border border-slate-200 dark:border-white/10 px-6 font-semibold transition hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-300"
              >
                <Briefcase size={18} /> Find jobs
              </Link>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default About;
