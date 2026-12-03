"use client";

import React, { useEffect, useRef, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  FileCheck,
  FileText,
  Loader2,
  RotateCcw,
  Sparkles,
  TrendingUp,
  UploadCloud,
  X,
  Zap,
} from "lucide-react";
import axios from "axios";
import { ResumeAnalysisResponse } from "@/type";
import { utils_service } from "@/context/AppContext";
import toast from "react-hot-toast";
import { GradientButton, ScoreRing } from "./marketing";
import { cn } from "@/lib/utils";

const scoreTone = (s: number) =>
  s >= 80 ? "from-emerald-400 to-green-600" : s >= 60 ? "from-amber-400 to-orange-500" : "from-rose-400 to-red-600";

const priorityStyle = (p: string) =>
  p === "high"
    ? "bg-red-50 text-red-700 border-red-200 dark:bg-red-500/15 dark:text-red-300 dark:border-red-500/30"
    : p === "medium"
    ? "bg-amber-50 text-amber-700 border-amber-200 dark:bg-amber-500/15 dark:text-amber-300 dark:border-amber-500/30"
    : "bg-blue-50 text-blue-700 border-blue-200 dark:bg-blue-500/15 dark:text-blue-300 dark:border-blue-500/30";

const ResumeAnalyzer = () => {
  const [open, setOpen] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [loading, setLoading] = useState(false);
  const [response, setResponse] = useState<ResumeAnalysisResponse | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const handleOpenRequest = () => setOpen(true);
    window.addEventListener("open-resume-analyzer", handleOpenRequest);
    return () => window.removeEventListener("open-resume-analyzer", handleOpenRequest);
  }, []);

  const acceptFile = (f?: File | null) => {
    if (!f) return;
    if (f.type !== "application/pdf") return toast.error("Please upload a PDF file");
    if (f.size > 5 * 1024 * 1024) return toast.error("File size should be less than 5MB");
    setFile(f);
  };

  const convertToBase64 = (f: File): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(f);
      reader.onload = () => resolve(reader.result as string);
      reader.onerror = (error) => reject(error);
    });

  const analyzeResume = async () => {
    if (!file) return toast.error("Please upload a resume");
    setLoading(true);
    try {
      const base64 = await convertToBase64(file);
      const { data } = await axios.post(`${utils_service}/api/utils/resume-analyser`, { pdfBase64: base64 });
      setResponse(data);
      toast.success("Resume analyzed successfully!");
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Failed to analyze resume");
    } finally {
      setLoading(false);
    }
  };

  const reset = () => {
    setFile(null);
    setResponse(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  return (
    <section className="relative py-16 md:py-24">
      <div className="container mx-auto px-4">
        {/* ================= banner ================= */}
        <div className="relative mx-auto max-w-6xl overflow-hidden rounded-[2rem] bg-gradient-to-br from-blue-600 via-indigo-600 to-violet-700 p-8 text-white shadow-[0_40px_80px_-30px_rgba(79,70,229,0.6)] sm:p-12">
          <div aria-hidden className="pointer-events-none absolute inset-0">
            <div className="absolute -right-20 -top-20 h-72 w-72 rounded-full bg-white/10 blur-2xl" />
            <div className="absolute -bottom-24 left-1/3 h-72 w-72 rounded-full bg-fuchsia-400/20 blur-3xl" />
            <div
              className="absolute inset-0 opacity-25"
              style={{ backgroundImage: "radial-gradient(rgb(255 255 255 / 0.5) 1px, transparent 1px)", backgroundSize: "20px 20px" }}
            />
          </div>

          <div className="relative grid items-center gap-10 lg:grid-cols-[1.1fr_1fr]">
            <div>
              <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-1.5 text-sm font-semibold backdrop-blur">
                <FileCheck size={15} /> AI-powered ATS analysis
              </span>
              <h2 className="mt-5 text-3xl font-extrabold leading-tight tracking-tight md:text-5xl">
                Is your resume
                <span className="block text-amber-300">ATS-ready?</span>
              </h2>
              <p className="mt-4 max-w-lg text-white/85 md:text-lg">
                Most companies filter resumes with Applicant Tracking Systems. Upload yours and get a score, a detailed
                breakdown and specific fixes in under a minute.
              </p>
              <ul className="mt-6 grid gap-2 text-sm sm:grid-cols-2">
                {["Instant 0–100 ATS score", "Formatting & keyword check", "Prioritised improvements", "Free · PDF up to 5 MB"].map((t) => (
                  <li key={t} className="flex items-center gap-2">
                    <CheckCircle2 size={16} className="shrink-0 text-emerald-300" /> {t}
                  </li>
                ))}
              </ul>
              <button
                onClick={() => setOpen(true)}
                className="hh-shine mt-8 inline-flex h-12 items-center gap-2 rounded-xl bg-white px-7 font-semibold text-indigo-700 shadow-xl transition hover:-translate-y-0.5"
              >
                <FileText size={18} /> Analyze my resume <ArrowRight size={18} />
              </button>
            </div>

            {/* sample result card */}
            <div className="relative mx-auto w-full max-w-sm">
              <div className="hh-float rounded-3xl bg-white p-6 text-slate-900 shadow-2xl dark:bg-slate-900 dark:text-white" style={{ "--z": "0px" } as React.CSSProperties}>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-xs uppercase tracking-wide text-slate-400">Sample result</p>
                    <p className="text-sm font-semibold">My_Resume.pdf</p>
                  </div>
                  <span className="rounded-full bg-emerald-50 dark:bg-emerald-500/15 px-2.5 py-1 text-xs font-bold text-emerald-700 dark:text-emerald-300">
                    Strong
                  </span>
                </div>
                <div className="mt-4 flex items-center gap-5">
                  <ScoreRing score={86} size={110} />
                  <div className="flex-1 space-y-2.5">
                    {[
                      ["Formatting", 92],
                      ["Keywords", 78],
                      ["Structure", 88],
                      ["Readability", 85],
                    ].map(([k, v]) => (
                      <div key={k as string}>
                        <div className="flex justify-between text-[11px]">
                          <span className="text-slate-500">{k}</span>
                          <span className="font-semibold">{v}%</span>
                        </div>
                        <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                          <div className={cn("h-full rounded-full bg-gradient-to-r", scoreTone(v as number))} style={{ width: `${v}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <div
                className="hh-float absolute -bottom-5 -left-4 flex items-center gap-2 rounded-2xl bg-white px-3 py-2 text-xs font-semibold text-slate-800 shadow-xl dark:bg-slate-900 dark:text-white sm:-left-8"
                style={{ animationDelay: "-3s" } as React.CSSProperties}
              >
                <AlertTriangle size={14} className="text-amber-500" /> Add keywords: React, AWS
              </div>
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
        <DialogContent className="max-h-[90vh] max-w-2xl overflow-y-auto rounded-3xl border border-indigo-200/70 dark:border-indigo-500/30 p-0 shadow-[0_0_80px_-20px_rgba(79,70,229,0.55)]">
          <div className="h-1.5 bg-gradient-to-r from-blue-600 via-indigo-500 to-violet-600" />
          <div className="p-6 sm:p-8">
            {!response ? (
              <>
                <DialogHeader className="text-center sm:text-center">
                  <span className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-violet-600 text-white shadow-lg">
                    <FileCheck size={26} />
                  </span>
                  <DialogTitle className="mt-3 text-2xl font-extrabold">AI Resume Analyzer</DialogTitle>
                  <DialogDescription>Upload your resume (PDF) and get instant ATS feedback.</DialogDescription>
                </DialogHeader>

                <div
                  onClick={() => fileInputRef.current?.click()}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragging(true);
                  }}
                  onDragLeave={() => setDragging(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragging(false);
                    acceptFile(e.dataTransfer.files?.[0]);
                  }}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && fileInputRef.current?.click()}
                  className={cn(
                    "mt-6 cursor-pointer rounded-2xl border-2 border-dashed p-8 text-center transition",
                    dragging
                      ? "border-indigo-500 bg-indigo-50 dark:bg-indigo-500/10"
                      : "border-slate-300 dark:border-white/15 bg-slate-50/70 dark:bg-slate-800/40 hover:border-indigo-400"
                  )}
                >
                  <UploadCloud size={40} className="mx-auto text-indigo-500" />
                  <p className="mt-3 font-semibold">{dragging ? "Drop your PDF here" : "Drag & drop your resume"}</p>
                  <p className="text-sm text-muted-foreground">or click to browse · PDF only · max 5 MB</p>
                </div>
                <input ref={fileInputRef} type="file" accept="application/pdf" onChange={(e) => acceptFile(e.target.files?.[0])} className="hidden" />

                {file && (
                  <div className="mt-4 flex items-center gap-3 rounded-2xl border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50/70 dark:bg-emerald-500/10 p-3">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 dark:bg-red-500/15 text-[10px] font-extrabold text-red-600">PDF</span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{file.name}</p>
                      <p className="text-xs text-muted-foreground">{(file.size / 1024).toFixed(0)} KB · ready to analyze</p>
                    </div>
                    <button onClick={reset} aria-label="Remove file" className="rounded-full p-1 text-muted-foreground hover:bg-white dark:hover:bg-slate-800">
                      <X size={16} />
                    </button>
                  </div>
                )}

                <GradientButton onClick={analyzeResume} disabled={loading || !file} className="mt-6 w-full">
                  {loading ? (
                    <>
                      <Loader2 size={18} className="animate-spin" /> Analyzing your resume…
                    </>
                  ) : (
                    <>
                      <Zap size={18} /> Analyze resume
                    </>
                  )}
                </GradientButton>
                {loading && (
                  <p className="mt-3 text-center text-xs text-muted-foreground">
                    Reading formatting, keywords and structure — this usually takes 10–30 seconds.
                  </p>
                )}
              </>
            ) : (
              <>
                <DialogHeader>
                  <DialogTitle className="flex items-center gap-2 text-2xl font-extrabold">
                    <Sparkles className="text-indigo-500" /> Your resume analysis
                  </DialogTitle>
                </DialogHeader>

                {/* score + summary */}
                <div className="mt-5 flex flex-col items-center gap-5 rounded-3xl bg-gradient-to-br from-indigo-50 to-violet-50 dark:from-indigo-500/10 dark:to-violet-500/10 p-5 sm:flex-row">
                  <ScoreRing score={response.atsScore} size={130} />
                  <div className="min-w-0 flex-1 text-center sm:text-left">
                    <p className="text-xs font-semibold uppercase tracking-wide text-indigo-600 dark:text-indigo-300">ATS compatibility</p>
                    <p className="mt-1 text-sm leading-relaxed">{response.summary}</p>
                  </div>
                </div>

                {/* breakdown */}
                <h3 className="mt-6 flex items-center gap-2 font-bold">
                  <TrendingUp size={18} className="text-indigo-500" /> Score breakdown
                </h3>
                <div className="mt-3 grid gap-3 sm:grid-cols-2">
                  {Object.entries(response.scoreBreakdown).map(([key, value]) => (
                    <div key={key} className="rounded-2xl border border-slate-200 dark:border-white/10 p-4">
                      <div className="flex items-center justify-between">
                        <p className="font-semibold capitalize">{key}</p>
                        <span className="text-sm font-bold">{value.score}%</span>
                      </div>
                      <div className="mt-2 h-2 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                        <div className={cn("h-full rounded-full bg-gradient-to-r", scoreTone(value.score))} style={{ width: `${value.score}%` }} />
                      </div>
                      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{value.feedback}</p>
                    </div>
                  ))}
                </div>

                {/* strengths */}
                {response.strengths?.length > 0 && (
                  <div className="mt-6 rounded-2xl border border-emerald-200 dark:border-emerald-500/30 bg-emerald-50/70 dark:bg-emerald-500/10 p-4">
                    <h3 className="flex items-center gap-2 font-bold text-emerald-700 dark:text-emerald-300">
                      <CheckCircle2 size={18} /> What your resume does well
                    </h3>
                    <ul className="mt-2 space-y-1.5 text-sm">
                      {response.strengths.map((s, i) => (
                        <li key={i} className="flex gap-2">
                          <span className="text-emerald-600">✓</span> {s}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                {/* suggestions */}
                <h3 className="mt-6 flex items-center gap-2 font-bold">
                  <AlertTriangle size={18} className="text-amber-500" /> How to improve
                </h3>
                <div className="mt-3 space-y-3">
                  {response.suggestions.map((s, i) => (
                    <div key={i} className="rounded-2xl border border-slate-200 dark:border-white/10 p-4">
                      <div className="flex items-start justify-between gap-3">
                        <h4 className="text-sm font-semibold">{s.category}</h4>
                        <span className={cn("rounded-full border px-2 py-0.5 text-[11px] font-semibold capitalize", priorityStyle(s.priority))}>
                          {s.priority}
                        </span>
                      </div>
                      <p className="mt-2 text-sm text-muted-foreground">
                        <b className="text-foreground">Issue:</b> {s.issue}
                      </p>
                      <p className="mt-1 text-sm text-muted-foreground">
                        <b className="text-foreground">Fix:</b> {s.recommendation}
                      </p>
                    </div>
                  ))}
                </div>

                <button
                  onClick={reset}
                  className="mt-6 inline-flex h-11 w-full items-center justify-center gap-2 rounded-xl border border-slate-200 dark:border-white/10 font-semibold transition hover:border-indigo-400 hover:text-indigo-600"
                >
                  <RotateCcw size={16} /> Analyze another resume
                </button>
              </>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </section>
  );
};

export default ResumeAnalyzer;
