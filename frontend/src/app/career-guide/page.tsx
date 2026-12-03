"use client";

import React from "react";
import CarrerGuide from "@/components/carrer-guide";
import TiltCard from "@/components/tilt-card";
import { FeatureGrid, GradientButton, SectionHeading, StepsTimeline, ToolHero } from "@/components/marketing";
import {
  ArrowRight,
  BookOpen,
  Compass,
  Lightbulb,
  ListChecks,
  Play,
  Plus,
  Sparkles,
  Target,
  TrendingUp,
} from "lucide-react";

const features = [
  { icon: Target, title: "Personalised job matches", description: "Career paths tailored to the skills you already have — not generic advice.", tone: "from-violet-500 to-purple-600" },
  { icon: TrendingUp, title: "Skill-gap analysis", description: "See exactly which skills to learn next to unlock better roles.", tone: "from-fuchsia-500 to-pink-600" },
  { icon: BookOpen, title: "Learning roadmap", description: "A step-by-step plan explaining why and how to learn each skill.", tone: "from-indigo-500 to-blue-600" },
  { icon: Sparkles, title: "Instant AI insights", description: "A full career breakdown in seconds, powered by AI.", tone: "from-amber-400 to-orange-500" },
];

const steps = [
  { icon: Plus, title: "Add your skills", description: "List the technical skills you already know." },
  { icon: Compass, title: "AI matches paths", description: "Our AI maps your skills to real career paths that fit you." },
  { icon: ListChecks, title: "Follow your roadmap", description: "Learn the recommended skills and grow toward your next role." },
];

const openGuide = () => {
  document.getElementById("guide")?.scrollIntoView({ behavior: "smooth" });
  window.dispatchEvent(new Event("open-career-guide"));
};

const CareerGuidePage = () => {
  return (
    <div className="min-h-screen overflow-hidden">
      <ToolHero
        badgeIcon={Compass}
        badge="AI-powered career matching"
        title="Find your path."
        highlight="Grow your career."
        subtitle="Add your skills and get instant, personalised career recommendations with a clear roadmap of what to learn next."
        primary={
          <GradientButton onClick={openGuide} className="from-violet-600 to-fuchsia-600 shadow-fuchsia-500/30">
            <Sparkles size={18} /> Get career guidance <ArrowRight size={18} />
          </GradientButton>
        }
        secondary={
          <button
            onClick={() => document.getElementById("how-it-works")?.scrollIntoView({ behavior: "smooth" })}
            className="inline-flex h-12 items-center gap-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white/70 dark:bg-slate-900/60 px-6 font-semibold transition hover:border-violet-400 hover:text-violet-600 dark:hover:text-violet-300"
          >
            <Play size={16} /> See how it works
          </button>
        }
        trust={["Free to use", "No sign-up needed", "Personalised in seconds"]}
        visual={
          <TiltCard max={8} glare={false} className="relative py-10">
            <div aria-hidden className="absolute inset-6 rounded-full bg-gradient-to-br from-violet-500/40 to-fuchsia-500/40 blur-3xl" />
            <div className="relative rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-slate-900 p-6 shadow-[0_40px_80px_-30px_rgba(91,33,182,0.55)]">
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Your top career paths</p>
              <div className="mt-4 space-y-3">
                {[
                  ["Frontend Engineer", 92, "from-violet-500 to-fuchsia-500"],
                  ["Full Stack Developer", 84, "from-indigo-500 to-violet-500"],
                  ["UI Engineer", 76, "from-blue-500 to-indigo-500"],
                ].map(([role, pct, tone]) => (
                  <div key={role as string} className="rounded-2xl border border-slate-100 dark:border-white/5 p-3">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-semibold">{role}</span>
                      <span className="font-bold text-violet-600 dark:text-violet-300">{pct}% fit</span>
                    </div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div className={`h-full rounded-full bg-gradient-to-r ${tone}`} style={{ width: `${pct}%` }} />
                    </div>
                  </div>
                ))}
              </div>
            </div>
            <div
              className="hh-float absolute -left-4 bottom-0 w-52 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/95 dark:bg-slate-900/95 p-4 shadow-xl sm:-left-10"
              style={{ "--z": "70px" } as React.CSSProperties}
            >
              <p className="text-xs font-bold">Skills to learn</p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                {["TypeScript", "System design", "Cloud"].map((s) => (
                  <span key={s} className="rounded-full bg-violet-50 dark:bg-violet-500/15 px-2 py-0.5 text-[11px] font-medium text-violet-700 dark:text-violet-300">
                    {s}
                  </span>
                ))}
              </div>
            </div>
            <div
              className="hh-float absolute -right-4 -top-8 w-56 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/95 dark:bg-slate-900/95 p-4 shadow-xl sm:-right-10"
              style={{ "--z": "100px", animationDelay: "-3s" } as React.CSSProperties}
            >
              <p className="flex items-center gap-1.5 text-xs font-bold"><Lightbulb size={13} className="text-amber-500" /> Learning tip</p>
              <p className="mt-1.5 text-[11px] font-medium">Ship 2–3 React projects on GitHub to prove real-world skill.</p>
            </div>
          </TiltCard>
        }
      />

      <div id="guide">
        <CarrerGuide />
      </div>

      <section id="how-it-works" className="relative py-16 md:py-24">
        <div className="container mx-auto px-4">
          <SectionHeading eyebrow="3 easy steps" icon={Compass} title="How it" highlight="works" subtitle="From your skills to a personalised roadmap in seconds." />
          <div className="mt-14">
            <StepsTimeline steps={steps} />
          </div>
        </div>
      </section>

      <section className="relative pb-20 pt-4 md:pb-28">
        <div className="container mx-auto px-4">
          <SectionHeading eyebrow="What you get" icon={Sparkles} title="Your career," highlight="mapped out" />
          <div className="mt-12">
            <FeatureGrid features={features} />
          </div>
        </div>
      </section>
    </div>
  );
};

export default CareerGuidePage;
