"use client";

import React from "react";
import ResumeAnalyzer from "@/components/resume-analyser";
import TiltCard from "@/components/tilt-card";
import { FeatureGrid, GradientButton, ScoreRing, SectionHeading, StepsTimeline, ToolHero } from "@/components/marketing";
import {
  AlertCircle,
  ArrowRight,
  Clock,
  FileCheck,
  Play,
  Rocket,
  ScanSearch,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  Upload,
  Wand2,
} from "lucide-react";

const features = [
  { icon: ShieldCheck, title: "ATS compatibility score", description: "An instant 0–100 score showing how well your resume passes Applicant Tracking Systems." },
  { icon: Target, title: "Detailed breakdown", description: "See how you score on formatting, keywords, structure and readability." },
  { icon: Sparkles, title: "Actionable suggestions", description: "Prioritised, specific fixes that make your resume stronger." },
  { icon: Clock, title: "Results in seconds", description: "Your full analysis is ready in under a minute — no waiting." },
];

const steps = [
  { icon: Upload, title: "Upload your resume", description: "Drop in your resume as a PDF (up to 5 MB)." },
  { icon: ScanSearch, title: "AI analyses it", description: "We check formatting, keywords, structure and readability like an ATS would." },
  { icon: Rocket, title: "Apply the fixes", description: "Follow the prioritised suggestions and apply with confidence." },
];

const openAnalyzer = () => {
  document.getElementById("analyzer")?.scrollIntoView({ behavior: "smooth" });
  window.dispatchEvent(new Event("open-resume-analyzer"));
};

const ResumeAnalyzerPage = () => {
  return (
    <div className="min-h-screen overflow-hidden">
      <ToolHero
        badgeIcon={FileCheck}
        badge="Free AI resume checker"
        title="Beat the ATS."
        highlight="Land more interviews."
        subtitle="Upload your resume and get an instant ATS score, a breakdown of what's holding it back and AI suggestions that actually improve your chances."
        primary={
          <GradientButton onClick={openAnalyzer}>
            <Upload size={18} /> Upload your resume <ArrowRight size={18} />
          </GradientButton>
        }
        secondary={
          <a
            href="https://www.youtube.com/watch?v=iYOz165wGkQ&t=1959s"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex h-12 items-center gap-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white/70 dark:bg-slate-900/60 px-6 font-semibold transition hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-300"
          >
            <Play size={16} /> See how it works
          </a>
        }
        trust={["Free to use", "No sign-up needed", "Results in under a minute"]}
        visual={
          <TiltCard max={8} glare={false} className="relative py-10">
            <div aria-hidden className="absolute inset-6 rounded-full bg-gradient-to-br from-blue-500/40 to-violet-500/40 blur-3xl" />
            <div className="relative rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-slate-900 p-6 shadow-[0_40px_80px_-30px_rgba(49,46,129,0.55)]">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs uppercase tracking-wide text-muted-foreground">ATS readiness</p>
                  <p className="text-sm font-semibold">Senior_Frontend.pdf</p>
                </div>
                <span className="rounded-full bg-emerald-50 dark:bg-emerald-500/15 px-2.5 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">Strong</span>
              </div>
              <div className="mt-5 flex flex-col items-center">
                <ScoreRing score={86} size={150} />
                <span className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 dark:text-emerald-400">
                  <TrendingUp size={13} /> +18 after applying fixes
                </span>
              </div>
            </div>
            <div
              className="hh-float absolute -left-4 bottom-0 w-56 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/95 dark:bg-slate-900/95 p-4 shadow-xl sm:-left-10"
              style={{ "--z": "70px" } as React.CSSProperties}
            >
              <p className="text-xs font-bold">Top issues</p>
              <ul className="mt-2 space-y-1.5 text-xs text-muted-foreground">
                <li className="flex items-center gap-1.5"><AlertCircle size={12} className="text-red-500" /> Weak action verbs</li>
                <li className="flex items-center gap-1.5"><AlertCircle size={12} className="text-amber-500" /> Missing keywords: React, AWS</li>
                <li className="flex items-center gap-1.5"><AlertCircle size={12} className="text-amber-500" /> Inconsistent dates</li>
              </ul>
            </div>
            <div
              className="hh-float absolute -right-4 -top-8 w-60 rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white/95 dark:bg-slate-900/95 p-4 shadow-xl sm:-right-10"
              style={{ "--z": "100px", animationDelay: "-3s" } as React.CSSProperties}
            >
              <p className="flex items-center gap-1.5 text-xs font-bold"><Wand2 size={13} className="text-indigo-500" /> AI rewrite</p>
              <p className="mt-1.5 text-[11px] text-muted-foreground line-through">Worked on dashboards for the team</p>
              <p className="mt-1 text-[11px] font-medium">Shipped 3 React dashboards used by 12k+ users, cutting load time 38%.</p>
            </div>
          </TiltCard>
        }
      />

      <div id="analyzer">
        <ResumeAnalyzer />
      </div>

      <section className="relative py-16 md:py-24">
        <div className="container mx-auto px-4">
          <SectionHeading eyebrow="3 easy steps" icon={Rocket} title="How it" highlight="works" subtitle="From upload to a stronger resume in under a minute." />
          <div className="mt-14">
            <StepsTimeline steps={steps} />
          </div>
        </div>
      </section>

      <section className="relative pb-20 pt-4 md:pb-28">
        <div className="container mx-auto px-4">
          <SectionHeading eyebrow="What you get" icon={Sparkles} title="Everything you need to" highlight="stand out" />
          <div className="mt-12">
            <FeatureGrid features={features} />
          </div>
        </div>
      </section>
    </div>
  );
};

export default ResumeAnalyzerPage;
