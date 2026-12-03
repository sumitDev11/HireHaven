"use client";
import { CareerGuideResponse } from "@/type";
import axios from "axios";
import {
  ArrowRight,
  BookOpen,
  Briefcase,
  CheckCircle2,
  Compass,
  Lightbulb,
  Loader2,
  Plus,
  RotateCcw,
  Sparkles,
  Target,
  TrendingUp,
  X,
} from "lucide-react";
import React, { useEffect, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "./ui/dialog";
import { utils_service } from "@/context/AppContext";
import toast from "react-hot-toast";
import { GradientButton } from "./marketing";

const SUGGESTED = ["React", "Python", "SQL", "Node.js", "Java", "Machine Learning", "Figma", "AWS"];

/** AI text may contain markdown/HTML — show it as plain, safe text. */
const plain = (s: string) => String(s || "").replace(/<[^>]*>/g, "").replace(/\*\*/g, "");

const CarrerGuide = () => {
  const [open, setOpen] = useState(false);
  const [skills, setSkills] = useState<string[]>([]);
  const [currentSkill, setCurrentSkill] = useState("");
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState<CareerGuideResponse | null>(null);

  useEffect(() => {
    const handleOpenRequest = () => setOpen(true);
    window.addEventListener("open-career-guide", handleOpenRequest);
    return () => window.removeEventListener("open-career-guide", handleOpenRequest);
  }, []);

  const addSkill = (s = currentSkill) => {
    const v = s.trim();
    if (v && !skills.some((x) => x.toLowerCase() === v.toLowerCase())) setSkills([...skills, v]);
    setCurrentSkill("");
  };

  const getCareerGuidance = async () => {
    if (skills.length === 0) return toast.error("Please add at least one skill");
    setLoading(true);
    try {
      const { data } = await axios.post(`${utils_service}/api/utils/career`, { skills });
      setResponse(data);
      toast.success("Career guidance generated");
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Could not generate guidance");
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setSkills([]);
    setCurrentSkill("");
    setResponse(null);
  };

  return (
    <section className="relative py-16 md:py-24">
      <div className="container mx-auto px-4">
        {/* ================= banner ================= */}
        <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[2rem] border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-slate-900/70 p-8 shadow-[0_30px_70px_-30px_rgba(79,70,229,0.45)] backdrop-blur sm:p-12">
          <div aria-hidden className="pointer-events-none absolute inset-0">
            <div className="absolute -left-20 -top-24 h-72 w-72 rounded-full bg-violet-300/30 dark:bg-violet-600/20 blur-3xl" />
            <div className="absolute -bottom-24 right-0 h-72 w-72 rounded-full bg-fuchsia-300/30 dark:bg-fuchsia-600/20 blur-3xl" />
          </div>

          <div className="relative grid items-center gap-10 lg:grid-cols-[1fr_1.1fr]">
            {/* sample card */}
            <div className="relative order-2 mx-auto w-full max-w-sm lg:order-1">
              <div className="hh-float rounded-3xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 p-6 shadow-2xl" style={{ "--z": "0px" } as React.CSSProperties}>
                <p className="text-xs uppercase tracking-wide text-muted-foreground">Best match for you</p>
                <div className="mt-2 flex items-center justify-between">
                  <p className="text-lg font-bold">Frontend Engineer</p>
                  <span className="rounded-full bg-emerald-50 dark:bg-emerald-500/15 px-2.5 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                    Great fit
                  </span>
                </div>
                <div className="mt-4 flex flex-wrap gap-1.5">
                  {["React", "JavaScript", "CSS"].map((s) => (
                    <span key={s} className="rounded-full bg-indigo-50 dark:bg-indigo-500/15 px-2.5 py-1 text-xs font-medium text-indigo-700 dark:text-indigo-300">
                      ✓ {s}
                    </span>
                  ))}
                </div>
                <p className="mt-4 text-xs font-semibold text-muted-foreground">Learn next</p>
                <div className="mt-2 space-y-2">
                  {[
                    ["TypeScript", 70],
                    ["System design", 40],
                    ["Testing", 55],
                  ].map(([k, v]) => (
                    <div key={k as string}>
                      <div className="flex justify-between text-[11px]">
                        <span>{k}</span>
                        <span className="text-muted-foreground">{v}% ready</span>
                      </div>
                      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div className="h-full rounded-full bg-gradient-to-r from-violet-500 to-fuchsia-500" style={{ width: `${v}%` }} />
                      </div>
                    </div>
                  ))}
                </div>
              </div>
              <div
                className="hh-float absolute -right-3 -top-5 flex items-center gap-2 rounded-2xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-3 py-2 text-xs font-semibold text-white shadow-xl sm:-right-8"
                style={{ animationDelay: "-3s" } as React.CSSProperties}
              >
                <Lightbulb size={14} /> 4 career paths found
              </div>
            </div>

            <div className="order-1 lg:order-2">
              <span className="inline-flex items-center gap-2 rounded-full border border-violet-200 dark:border-violet-500/30 bg-violet-50 dark:bg-violet-500/10 px-4 py-1.5 text-sm font-semibold text-violet-700 dark:text-violet-300">
                <Compass size={15} /> AI career guidance
              </span>
              <h2 className="mt-5 text-3xl font-extrabold leading-tight tracking-tight md:text-5xl">
                Not sure what&apos;s
                <span className="bg-gradient-to-r from-violet-600 to-fuchsia-500 bg-clip-text text-transparent"> next?</span>
              </h2>
              <p className="mt-4 max-w-lg text-muted-foreground md:text-lg">
                Tell us your skills and our AI suggests career paths that fit you — plus a clear roadmap of what to learn
                next to get there.
              </p>
              <ul className="mt-6 grid gap-2 text-sm sm:grid-cols-2">
                {["Roles matched to your skills", "Why each role fits you", "Skill-gap roadmap", "How to learn each skill"].map((t) => (
                  <li key={t} className="flex items-center gap-2">
                    <CheckCircle2 size={16} className="shrink-0 text-violet-500" /> {t}
                  </li>
                ))}
              </ul>
              <button
                onClick={() => setOpen(true)}
                className="hh-shine mt-8 inline-flex h-12 items-center gap-2 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-7 font-semibold text-white shadow-lg shadow-fuchsia-500/30 transition hover:-translate-y-0.5"
              >
                <Sparkles size={18} /> Get career guidance <ArrowRight size={18} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* ================= dialog ================= */}
      <Dialog
        open={open}
        onOpenChange={(o) => {
          setOpen(o);
          if (!o && !loading) reset();
        }}
      >
        <DialogContent className="max-h-[90vh] max-w-4xl overflow-y-auto rounded-3xl border border-violet-200/70 dark:border-violet-500/30 p-0 shadow-[0_0_80px_-20px_rgba(139,92,246,0.55)]">
          <div className="h-1.5 bg-gradient-to-r from-violet-600 via-fuchsia-500 to-pink-500" />
          <div className="p-6 sm:p-8">
            {!response ? (
              <>
                <DialogHeader className="text-center sm:text-center">
                  <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-violet-600 to-fuchsia-600 text-white shadow-lg">
                    <Compass size={26} />
                  </span>
                  <DialogTitle className="mt-3 text-2xl font-extrabold">AI Career Guide</DialogTitle>
                  <DialogDescription>Add your skills to get personalised career recommendations.</DialogDescription>
                </DialogHeader>

                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    addSkill();
                  }}
                  className="mt-6 flex gap-2"
                >
                  <input
                    placeholder="Type a skill, e.g. React"
                    aria-label="Skill"
                    value={currentSkill}
                    onChange={(e) => setCurrentSkill(e.target.value)}
                    className="h-11 min-w-0 flex-1 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800/60 px-4 text-sm outline-none focus:border-violet-400 focus:ring-2 focus:ring-violet-500/20"
                  />
                  <button
                    type="submit"
                    disabled={!currentSkill.trim()}
                    className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-gradient-to-r from-violet-600 to-fuchsia-600 px-5 text-sm font-semibold text-white disabled:opacity-50"
                  >
                    <Plus size={16} /> Add
                  </button>
                </form>

                <div className="mt-3 flex flex-wrap items-center gap-1.5">
                  <span className="text-xs text-muted-foreground">Quick add:</span>
                  {SUGGESTED.filter((s) => !skills.includes(s)).map((s) => (
                    <button
                      key={s}
                      onClick={() => addSkill(s)}
                      className="rounded-full border border-dashed border-slate-300 dark:border-white/15 px-2.5 py-1 text-xs text-muted-foreground transition hover:border-violet-400 hover:text-violet-600"
                    >
                      + {s}
                    </button>
                  ))}
                </div>

                <div className="mt-5 min-h-[72px] rounded-2xl border border-slate-200 dark:border-white/10 bg-slate-50/60 dark:bg-slate-800/30 p-4">
                  {skills.length === 0 ? (
                    <p className="text-center text-sm text-muted-foreground">Your skills will appear here</p>
                  ) : (
                    <>
                      <p className="mb-2 text-xs font-semibold text-muted-foreground">Your skills ({skills.length})</p>
                      <div className="flex flex-wrap gap-2">
                        {skills.map((s) => (
                          <span
                            key={s}
                            className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-violet-50 to-fuchsia-50 dark:from-violet-500/15 dark:to-fuchsia-500/15 border border-violet-200 dark:border-violet-500/30 py-1.5 pl-3 pr-1.5 text-sm font-medium text-violet-800 dark:text-violet-200"
                          >
                            {s}
                            <button
                              type="button"
                              aria-label={`Remove ${s}`}
                              onClick={() => setSkills(skills.filter((x) => x !== s))}
                              className="flex h-5 w-5 items-center justify-center rounded-full hover:bg-red-100 hover:text-red-600 dark:hover:bg-red-500/20"
                            >
                              <X size={12} />
                            </button>
                          </span>
                        ))}
                      </div>
                    </>
                  )}
                </div>

                <GradientButton
                  onClick={getCareerGuidance}
                  disabled={loading || skills.length === 0}
                  className="mt-6 w-full from-violet-600 to-fuchsia-600 shadow-fuchsia-500/30"
                >
                  {loading ? (
                    <>
                      <Loader2 size={18} className="animate-spin" /> Analyzing your skills…
                    </>
                  ) : (
                    <>
                      <Sparkles size={18} /> Generate career guidance
                    </>
                  )}
                </GradientButton>
              </>
            ) : (
              <>
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2 text-2xl font-extrabold">
                    <Target className="text-violet-500" /> Your personalised career guide
                  </DialogTitle>
                </DialogHeader>

                <div className="mt-5 flex gap-3 rounded-3xl bg-gradient-to-br from-violet-50 to-fuchsia-50 dark:from-violet-500/10 dark:to-fuchsia-500/10 p-5">
                  <Lightbulb className="mt-0.5 shrink-0 text-violet-500" size={20} />
                  <p className="text-sm leading-relaxed">{plain(response.summary)}</p>
                </div>

                <h3 className="mt-6 flex items-center gap-2 font-bold">
                  <Briefcase size={18} className="text-violet-500" /> Recommended career paths
                </h3>
                <div className="mt-3 grid gap-3 md:grid-cols-2">
                  {response.jobOptions.map((job, i) => (
                    <div key={i} className="rounded-2xl border border-slate-200 dark:border-white/10 p-4 transition hover:border-violet-300 hover:shadow-[0_14px_34px_-20px_rgba(139,92,246,0.6)]">
                      <div className="flex items-center gap-2">
                        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-gradient-to-br from-violet-600 to-fuchsia-600 text-xs font-bold text-white">
                          {i + 1}
                        </span>
                        <h4 className="font-bold">{plain(job.title)}</h4>
                      </div>
                      <p className="mt-2 text-sm text-muted-foreground">
                        <b className="text-foreground">What you&apos;d do:</b> {plain(job.responsibilities)}
                      </p>
                      <p className="mt-1.5 text-sm text-muted-foreground">
                        <b className="text-foreground">Why it fits:</b> {plain(job.why)}
                      </p>
                    </div>
                  ))}
                </div>

                <h3 className="mt-6 flex items-center gap-2 font-bold">
                  <TrendingUp size={18} className="text-violet-500" /> Skills to learn next
                </h3>
                <div className="mt-3 space-y-4">
                  {response.skillsToLearn.map((cat, i) => (
                    <div key={i} className="rounded-2xl border border-slate-200 dark:border-white/10 p-4">
                      <p className="text-sm font-bold text-violet-700 dark:text-violet-300">{plain(cat.category)}</p>
                      <div className="mt-3 grid gap-3 md:grid-cols-2">
                        {cat.skills.map((skill, j) => (
                          <div key={j} className="rounded-xl bg-slate-50 dark:bg-slate-800/50 p-3 text-sm">
                            <p className="font-semibold">{plain(skill.title)}</p>
                            <p className="mt-1 text-xs text-muted-foreground">
                              <b>Why:</b> {plain(skill.why)}
                            </p>
                            <p className="mt-1 text-xs text-muted-foreground">
                              <b>How:</b> {plain(skill.how)}
                            </p>
                          </div>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>

                {response.learningApproach?.points?.length > 0 && (
                  <div className="mt-6 rounded-2xl border border-violet-200 dark:border-violet-500/30 bg-violet-50/60 dark:bg-violet-500/10 p-4">
                    <h3 className="flex items-center gap-2 font-bold">
                      <BookOpen size={18} className="text-violet-500" /> {plain(response.learningApproach.title) || "How to approach learning"}
                    </h3>
                    <ul className="mt-2 space-y-1.5 text-sm">
                      {response.learningApproach.points.map((p, i) => (
                        <li key={i} className="flex gap-2">
                          <CheckCircle2 size={15} className="mt-0.5 shrink-0 text-violet-500" /> {plain(p)}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <button
                  onClick={reset}
                  className="mt-6 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-white/10 font-semibold transition hover:border-violet-400 hover:text-violet-600"
                >
                  <RotateCcw size={16} /> Start a new analysis
                </button>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
};

export default CarrerGuide;
