"use client";
import { job_service } from "@/context/AppContext";
import axios from "axios";
import { useParams } from "next/navigation";
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import toast from "react-hot-toast";
import {
  AlertTriangle,
  Brain,
  Calculator,
  CheckCircle2,
  ClipboardList,
  Clock,
  Code2,
  Cpu,
  Loader2,
  Play,
  Send,
  ShieldAlert,
  ShieldX,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useProctor } from "@/components/proctor/use-proctor";
import {
  BlockingOverlay,
  CameraCheck,
  CameraPreview,
  FaceStatusPill,
  WarningModal,
} from "@/components/proctor/proctor-ui";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */
type MCQ = { question: string; options: string[] };
type Sample = { input: string; output: string };
type Problem = {
  title: string;
  statement: string;
  input_format: string;
  output_format: string;
  constraints: string;
  samples: Sample[];
};
type Paper = { technical: MCQ[]; aptitude: MCQ[]; reasoning: MCQ[]; dsa: Problem[] };
type Lang = "python" | "javascript" | "cpp" | "java";
type MCQKey = "technical" | "aptitude" | "reasoning";

interface Info {
  job_title: string;
  company_name: string;
  duration_min: number;
  state: "not_started" | "in_progress" | "submitted" | "expired" | "closed";
  deadline?: string;
  score?: number;
  passed?: boolean | null;
  terminated?: boolean;
  proctor?: { warnings: number; max_warnings: number; terminated: boolean };
}

interface RunResult {
  input: string;
  expected: string;
  stdout: string;
  stderr: string;
  status: string;
}

interface FinalResult {
  score: number;
  passed: boolean;
  terminated?: boolean;
  sections: Record<string, { correct: number; total: number }>;
  dsa: { title: string; passed: number; total: number; status: string }[];
}

const LANGS: { id: Lang; label: string }[] = [
  { id: "python", label: "Python 3" },
  { id: "javascript", label: "JavaScript (Node)" },
  { id: "cpp", label: "C++ 17" },
  { id: "java", label: "Java" },
];

const STARTER: Record<Lang, string> = {
  python: `import sys

def main():
    data = sys.stdin.read().split()
    # write your solution here


main()
`,
  javascript: `const data = require("fs").readFileSync(0, "utf8").trim().split(/\\s+/);
// write your solution here
`,
  cpp: `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);
    // write your solution here

    return 0;
}
`,
  java: `import java.util.*;
import java.io.*;

public class Main {
    public static void main(String[] args) throws IOException {
        BufferedReader br = new BufferedReader(new InputStreamReader(System.in));
        // write your solution here

    }
}
`,
};

const MCQ_TABS: { key: MCQKey; label: string; icon: React.ElementType }[] = [
  { key: "technical", label: "Technical", icon: Cpu },
  { key: "aptitude", label: "Aptitude", icon: Calculator },
  { key: "reasoning", label: "Reasoning", icon: Brain },
];

type Tab = MCQKey | "dsa0" | "dsa1";

interface Saved {
  mcq: Record<MCQKey, (number | null)[]>;
  dsa: { language: Lang; code: Record<Lang, string> }[];
}

const STATUS_LABEL: Record<string, string> = {
  passed: "Passed",
  wrong_answer: "Wrong answer",
  compile_error: "Compilation error",
  runtime_error: "Runtime error",
  timeout: "Time limit exceeded",
  runner_error: "Runner unavailable",
  not_attempted: "Not attempted",
};

const Shell = ({ children }: { children: React.ReactNode }) => (
  <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-10 bg-muted/40">
    <div className="w-full max-w-xl rounded-2xl border bg-background shadow-xl p-8">{children}</div>
  </div>
);

/* ------------------------------------------------------------------ */
const AssessmentPage = () => {
  const { token } = useParams<{ token: string }>();
  const base = `${job_service}/api/job/assessment/${token}`;
  const storageKey = `hh-oa-${token}`;

  const [info, setInfo] = useState<Info | null>(null);
  const [error, setError] = useState("");
  const [starting, setStarting] = useState(false);
  const [paper, setPaper] = useState<Paper | null>(null);
  const [deadline, setDeadline] = useState<number>(0);
  const [now, setNow] = useState(Date.now());
  const [tab, setTab] = useState<Tab>("technical");
  const [saved, setSaved] = useState<Saved | null>(null);
  const [runResults, setRunResults] = useState<Record<number, RunResult[] | null>>({});
  const [running, setRunning] = useState<number | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<FinalResult | null>(null);
  const submittedRef = useRef(false);
  const [consent, setConsent] = useState(false);

  /* ---------- proctoring ---------- */
  const submitRef = useRef<(reason?: "time" | "terminated") => void>(() => {});
  const proctor = useProctor({
    apiBase: base,
    active: !!paper && !result && !submitting,
    initialWarnings: info?.proctor?.warnings ?? 0,
    maxWarnings: info?.proctor?.max_warnings ?? 3,
    onTerminated: () => submitRef.current("terminated"),
  });
  const proctorReady =
    !!proctor.stream &&
    proctor.modelReady &&
    proctor.faceStatus === "ok" &&
    consent &&
    proctor.fullscreenSupported;

  /* ---------- load info ---------- */
  useEffect(() => {
    axios
      .get(base)
      .then(({ data }) => setInfo(data))
      .catch((e) => setError(e.response?.data?.message || "Could not load assessment"));
  }, [base]);

  /* ---------- start / resume ---------- */
  const start = async () => {
    if (!proctorReady) return;
    // Must be called directly from the click (browsers require a user gesture)
    const fs = await proctor.enterFullscreen();
    if (!fs) {
      toast.error("Please allow full-screen mode to start the assessment");
      return;
    }
    setStarting(true);
    try {
      const { data } = await axios.post(`${base}/start`);
      const p: Paper = data.questions;
      setPaper(p);
      setDeadline(new Date(data.deadline).getTime());
      // Identity photo for the recruiter (logged, not a warning)
      proctor.report("start_photo", { snapshot: true, force: true });

      let restored: Saved | null = null;
      try {
        const raw = localStorage.getItem(storageKey);
        if (raw) restored = JSON.parse(raw);
      } catch {}
      setSaved(
        restored || {
          mcq: {
            technical: p.technical.map(() => null),
            aptitude: p.aptitude.map(() => null),
            reasoning: p.reasoning.map(() => null),
          },
          dsa: p.dsa.map(() => ({ language: "python", code: { ...STARTER } })),
        }
      );
    } catch (e: any) {
      toast.error(e.response?.data?.message || "Could not start the assessment");
      proctor.exitFullscreen();
    } finally {
      setStarting(false);
    }
  };
  // (After a refresh the candidate must pass the camera check again and click
  //  "Resume" — camera and full-screen both need a fresh user permission.)

  /* ---------- persist answers locally ---------- */
  useEffect(() => {
    if (!saved) return;
    try {
      localStorage.setItem(storageKey, JSON.stringify(saved));
    } catch {}
  }, [saved, storageKey]);

  /* ---------- timer ---------- */
  useEffect(() => {
    if (!paper || result) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [paper, result]);

  const remaining = Math.max(0, deadline - now);

  /* ---------- warn before leaving ---------- */
  useEffect(() => {
    if (!paper || result) return;
    const h = (e: BeforeUnloadEvent) => {
      e.preventDefault();
    };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [paper, result]);

  /* ---------- submit ---------- */
  const submit = useCallback(
    async (reason?: "time" | "terminated") => {
      if (!saved || submittedRef.current) return;
      submittedRef.current = true;
      setSubmitting(true);
      setConfirmOpen(false);
      if (reason === "time") toast("Time is up — submitting your answers…", { icon: "⏰" });
      if (reason === "terminated")
        toast.error("Too many violations — your assessment has been terminated.", { duration: 6000 });
      try {
        const { data } = await axios.post(`${base}/submit`, {
          mcq: saved.mcq,
          dsa: saved.dsa.map((d) => ({ language: d.language, code: d.code[d.language] })),
        });
        setResult(data);
        proctor.stopCamera();
        proctor.exitFullscreen();
        try {
          localStorage.removeItem(storageKey);
        } catch {}
      } catch (e: any) {
        submittedRef.current = false;
        toast.error(e.response?.data?.message || "Submit failed, please try again");
      } finally {
        setSubmitting(false);
      }
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [saved, base, storageKey]
  );
  submitRef.current = submit;

  useEffect(() => {
    if (paper && !result && deadline && remaining === 0) submit("time");
  }, [remaining, paper, result, deadline, submit]);

  // Already terminated (e.g. after a refresh): submit straight away
  useEffect(() => {
    if (paper && saved && !result && info?.proctor?.terminated) submit("terminated");
  }, [paper, saved, result, info?.proctor?.terminated, submit]);

  /* ---------- run sample tests ---------- */
  const runCode = async (i: number) => {
    if (!saved) return;
    setRunning(i);
    setRunResults((r) => ({ ...r, [i]: null }));
    try {
      const d = saved.dsa[i];
      const { data } = await axios.post(`${base}/run`, {
        problem: i,
        language: d.language,
        code: d.code[d.language],
      });
      setRunResults((r) => ({ ...r, [i]: data.results }));
    } catch (e: any) {
      toast.error(e.response?.data?.message || "Run failed");
    } finally {
      setRunning(null);
    }
  };

  /* ---------- helpers ---------- */
  const answeredCount = useMemo(() => {
    if (!saved) return { done: 0, total: 0 };
    const all = [...saved.mcq.technical, ...saved.mcq.aptitude, ...saved.mcq.reasoning];
    const codeDone = saved.dsa.filter(
      (d) => d.code[d.language].trim() !== STARTER[d.language].trim()
    ).length;
    return {
      done: all.filter((v) => v !== null).length + codeDone,
      total: all.length + saved.dsa.length,
    };
  }, [saved]);

  const setAnswer = (sec: MCQKey, qi: number, oi: number) =>
    setSaved((s) =>
      s ? { ...s, mcq: { ...s.mcq, [sec]: s.mcq[sec].map((v, i) => (i === qi ? oi : v)) } } : s
    );

  const setCode = (pi: number, code: string) =>
    setSaved((s) =>
      s
        ? {
            ...s,
            dsa: s.dsa.map((d, i) =>
              i === pi ? { ...d, code: { ...d.code, [d.language]: code } } : d
            ),
          }
        : s
    );

  const setLang = (pi: number, language: Lang) =>
    setSaved((s) =>
      s ? { ...s, dsa: s.dsa.map((d, i) => (i === pi ? { ...d, language } : d)) } : s
    );

  const mm = Math.floor(remaining / 60000);
  const ss = Math.floor((remaining % 60000) / 1000);

  /* ================================================================ */
  /* Screens                                                          */
  /* ================================================================ */
  if (error) {
    return (
      <Shell>
        <XCircle className="text-red-500" size={36} />
        <h1 className="mt-4 text-2xl font-bold">Link not valid</h1>
        <p className="mt-2 text-muted-foreground">{error}</p>
      </Shell>
    );
  }

  if (!info) {
    return (
      <Shell>
        <div className="flex items-center gap-3">
          <Loader2 className="animate-spin text-blue-600" />
          <span>Loading your assessment…</span>
        </div>
      </Shell>
    );
  }

  /* ---------- result ---------- */
  if (result || info.state === "submitted") {
    const score = result?.score ?? info.score ?? 0;
    const passed = result?.passed ?? info.passed;
    const wasTerminated = result?.terminated ?? info.terminated;
    if (wasTerminated) {
      return (
        <Shell>
          <ShieldX className="text-red-600" size={40} />
          <h1 className="mt-4 text-2xl font-bold">Assessment terminated</h1>
          <p className="mt-1 text-muted-foreground">
            {info.job_title} · {info.company_name}
          </p>
          <p className="mt-4 text-sm text-muted-foreground">
            Your assessment was ended automatically because the proctoring system detected
            repeated rule violations after <b className="text-foreground">3 warnings</b> (face not
            visible, another person, tab switching or leaving full-screen).
          </p>
          <p className="mt-3 text-sm text-muted-foreground">
            The recruiter has been sent your proctoring log. If you believe this was a technical
            problem, please contact them. We&apos;ve also emailed you this result.
          </p>
        </Shell>
      );
    }
    return (
      <Shell>
        {passed ? (
          <CheckCircle2 className="text-green-600" size={40} />
        ) : (
          <ClipboardList className="text-blue-600" size={40} />
        )}
        <h1 className="mt-4 text-2xl font-bold">Assessment submitted</h1>
        <p className="mt-1 text-muted-foreground">
          {info.job_title} · {info.company_name}
        </p>
        <div className="mt-6 flex items-end gap-2">
          <span className="text-5xl font-extrabold">{score}</span>
          <span className="text-lg text-muted-foreground mb-1">/ 100</span>
        </div>
        <p className={cn("mt-3 font-medium", passed ? "text-green-600" : "text-muted-foreground")}>
          {passed
            ? "🎉 You cleared the assessment! Your interview has been scheduled — check your email for the date, time and link."
            : "Thank you for taking the assessment. We've emailed you the result."}
        </p>

        {result && (
          <div className="mt-6 space-y-2 text-sm">
            {MCQ_TABS.map((t) =>
              result.sections[t.key] ? (
                <div key={t.key} className="flex justify-between border-b py-2">
                  <span>{t.label}</span>
                  <span className="font-medium">
                    {result.sections[t.key].correct} / {result.sections[t.key].total} correct
                  </span>
                </div>
              ) : null
            )}
            {result.dsa.map((d, i) => (
              <div key={i} className="flex justify-between border-b py-2 gap-4">
                <span className="truncate">DSA {i + 1}: {d.title}</span>
                <span className="font-medium shrink-0">
                  {d.passed} / {d.total} tests
                </span>
              </div>
            ))}
          </div>
        )}
      </Shell>
    );
  }

  if (info.state === "expired" || info.state === "closed") {
    return (
      <Shell>
        <AlertTriangle className="text-amber-500" size={36} />
        <h1 className="mt-4 text-2xl font-bold">
          {info.state === "expired" ? "This link has expired" : "Assessment closed"}
        </h1>
        <p className="mt-2 text-muted-foreground">
          {info.state === "expired"
            ? "Assessment links are valid for 7 days after you're shortlisted."
            : "This assessment is no longer available for your application."}
        </p>
      </Shell>
    );
  }

  /* ---------- intro ---------- */
  if (!paper) {
    return (
      <Shell>
        <p className="text-sm font-semibold text-blue-600">Online Assessment</p>
        <h1 className="mt-1 text-2xl font-bold">{info.job_title}</h1>
        <p className="text-muted-foreground">{info.company_name}</p>

        <div className="mt-6 grid grid-cols-2 gap-3 text-sm">
          {[
            { icon: Cpu, t: "Technical MCQs", d: "From the job description" },
            { icon: Calculator, t: "Aptitude MCQs", d: "Quantitative" },
            { icon: Brain, t: "Reasoning MCQs", d: "Logical reasoning" },
            { icon: Code2, t: "2 DSA problems", d: "Python · JS · C++ · Java" },
          ].map(({ icon: Icon, t, d }) => (
            <div key={t} className="rounded-xl border p-3">
              <Icon size={18} className="text-blue-600" />
              <p className="mt-2 font-semibold">{t}</p>
              <p className="text-xs text-muted-foreground">{d}</p>
            </div>
          ))}
        </div>

        {info.state === "in_progress" && (
          <div className="mt-6 rounded-lg border border-amber-300 bg-amber-50 dark:bg-amber-950/30 p-3 text-sm">
            ⏳ Your assessment is already in progress and the timer is running. Turn on your camera
            and click <b>Resume</b> to continue.
            {(info.proctor?.warnings ?? 0) > 0 && (
              <> You have <b>{info.proctor?.warnings} of {info.proctor?.max_warnings}</b> warnings.</>
            )}
          </div>
        )}

        <ul className="mt-6 space-y-2 text-sm text-muted-foreground list-disc pl-5">
          <li>
            Duration: <b className="text-foreground">{info.duration_min} minutes</b>. The timer starts
            when you click Start and keeps running if you close the page.
          </li>
          <li>You can attempt this assessment only once.</li>
          <li>Answers are submitted automatically when the time runs out.</li>
          <li>Coding problems read from standard input and print to standard output.</li>
          <li>
            <b className="text-foreground">Proctoring rules:</b> camera on with only your face
            visible, stay in full-screen, no tab switching, no copy/paste. You get{" "}
            <b className="text-foreground">3 warnings</b> — the next violation ends the test.
          </li>
        </ul>

        <CameraCheck proctor={proctor} consent={consent} setConsent={setConsent} />

        <button
          onClick={start}
          disabled={starting || !proctorReady}
          className="mt-6 w-full h-11 rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
        >
          {starting ? (
            <>
              <Loader2 size={18} className="animate-spin" /> Preparing your questions… (up to a minute)
            </>
          ) : info.state === "in_progress" ? (
            "Resume Assessment in full-screen"
          ) : (
            "Start Assessment in full-screen"
          )}
        </button>
        {!proctorReady && !starting && (
          <p className="mt-2 text-center text-xs text-muted-foreground">
            Turn on your camera, make sure only your face is clearly visible, and accept the rules
            to continue.
          </p>
        )}
      </Shell>
    );
  }

  /* ---------- taking the test ---------- */
  if (!saved) return null;
  const isDsa = tab === "dsa0" || tab === "dsa1";
  const pi = tab === "dsa1" ? 1 : 0;
  const problem = paper.dsa[pi];

  return (
    // Fixed full-viewport layer: covers the site navbar so the candidate can't
    // navigate away mid-test. Text selection is disabled except in the editor.
    <div className="fixed inset-0 z-50 overflow-y-auto bg-muted/40 select-none">
      {/* Proctoring: warnings, full-screen / camera gates, live camera */}
      <WarningModal
        warning={proctor.lastWarning}
        onClose={() => {
          proctor.dismissWarning();
          if (!proctor.isFullscreen) proctor.enterFullscreen();
        }}
      />
      {!submitting && !proctor.lastWarning && !proctor.isFullscreen && (
        <BlockingOverlay kind="fullscreen" onFix={proctor.enterFullscreen} />
      )}
      {!submitting && !proctor.lastWarning && proctor.isFullscreen && !proctor.stream && (
        <BlockingOverlay kind="camera" onFix={proctor.startCamera} />
      )}
      <div className="fixed bottom-4 right-4 z-[45] w-44 sm:w-52 rounded-xl overflow-hidden border-2 border-white shadow-2xl bg-slate-900">
        <CameraPreview stream={proctor.stream} className="w-full aspect-[4/3]" />
        <div className="absolute left-1.5 top-1.5">
          <FaceStatusPill status={proctor.modelReady ? proctor.faceStatus : "starting"} />
        </div>
        <div className="absolute bottom-0 inset-x-0 bg-black/60 text-white text-[10px] px-2 py-1 flex items-center gap-1">
          <ShieldAlert size={11} /> Proctored · Warnings {proctor.warnings}/{proctor.max}
        </div>
      </div>

      {/* Top bar */}
      <div className="sticky top-0 z-40 border-b bg-background/95 backdrop-blur">
        <div className="max-w-7xl mx-auto px-4 py-3 flex flex-wrap items-center gap-3 justify-between">
          <div className="min-w-0">
            <p className="font-semibold truncate">{info.job_title} · Online Assessment</p>
            <p className="text-xs text-muted-foreground">
              {answeredCount.done} of {answeredCount.total} answered
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div
              className={cn(
                "hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full text-sm font-semibold",
                proctor.warnings === 0
                  ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300"
                  : proctor.warnings >= proctor.max
                  ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300"
                  : "bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300"
              )}
              title="Proctoring warnings"
            >
              <ShieldAlert size={15} /> {proctor.warnings}/{proctor.max} warnings
            </div>
            <div
              className={cn(
                "flex items-center gap-1.5 px-3 py-1.5 rounded-full font-mono font-semibold text-sm",
                remaining < 5 * 60000
                  ? "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300 animate-pulse"
                  : "bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-300"
              )}
              aria-live="polite"
            >
              <Clock size={15} /> {String(mm).padStart(2, "0")}:{String(ss).padStart(2, "0")}
            </div>
            <button
              onClick={() => setConfirmOpen(true)}
              disabled={submitting}
              className="h-9 px-4 rounded-full bg-green-600 hover:bg-green-700 text-white text-sm font-semibold flex items-center gap-1.5 disabled:opacity-60"
            >
              {submitting ? <Loader2 size={15} className="animate-spin" /> : <Send size={15} />}
              {submitting ? "Grading…" : "Submit"}
            </button>
          </div>
        </div>

        {/* Section tabs */}
        <div className="max-w-7xl mx-auto px-4 flex gap-1 overflow-x-auto">
          {MCQ_TABS.map((t) => {
            const done = saved.mcq[t.key].filter((v) => v !== null).length;
            return (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={cn(
                  "shrink-0 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors",
                  tab === t.key
                    ? "border-blue-600 text-blue-600"
                    : "border-transparent text-muted-foreground hover:text-foreground"
                )}
              >
                {t.label}{" "}
                <span className="text-xs opacity-70">
                  ({done}/{saved.mcq[t.key].length})
                </span>
              </button>
            );
          })}
          {paper.dsa.map((_, i) => (
            <button
              key={i}
              onClick={() => setTab(i === 0 ? "dsa0" : "dsa1")}
              className={cn(
                "shrink-0 px-4 py-2.5 text-sm font-medium border-b-2 transition-colors",
                tab === (i === 0 ? "dsa0" : "dsa1")
                  ? "border-blue-600 text-blue-600"
                  : "border-transparent text-muted-foreground hover:text-foreground"
              )}
            >
              DSA {i + 1}
            </button>
          ))}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-6">
        {!isDsa ? (
          /* ---------- MCQ section ---------- */
          <div className="max-w-3xl mx-auto space-y-5">
            {paper[tab as MCQKey].map((q, qi) => (
              <div key={qi} className="rounded-xl border bg-background p-5 shadow-sm">
                <p className="font-medium">
                  <span className="text-blue-600 mr-2">Q{qi + 1}.</span>
                  <span className="whitespace-pre-line">{q.question}</span>
                </p>
                <div className="mt-4 grid gap-2">
                  {q.options.map((opt, oi) => {
                    const selected = saved.mcq[tab as MCQKey][qi] === oi;
                    return (
                      <label
                        key={oi}
                        className={cn(
                          "flex items-start gap-3 rounded-lg border-2 px-3 py-2.5 cursor-pointer transition-colors",
                          selected
                            ? "border-blue-600 bg-blue-50 dark:bg-blue-950/40"
                            : "border-border hover:border-blue-300"
                        )}
                      >
                        <input
                          type="radio"
                          name={`${tab}-${qi}`}
                          checked={selected}
                          onChange={() => setAnswer(tab as MCQKey, qi, oi)}
                          className="mt-1 accent-blue-600"
                        />
                        <span className="text-sm">
                          <b className="mr-1">{String.fromCharCode(65 + oi)}.</b>
                          {opt}
                        </span>
                      </label>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        ) : (
          /* ---------- DSA problem ---------- */
          <div className="grid lg:grid-cols-2 gap-5">
            <div className="rounded-xl border bg-background p-5 shadow-sm lg:max-h-[calc(100vh-14rem)] lg:overflow-y-auto">
              <h2 className="text-xl font-bold">{problem.title}</h2>
              <p className="mt-3 whitespace-pre-line text-sm leading-relaxed">{problem.statement}</p>
              {[
                ["Input format", problem.input_format],
                ["Output format", problem.output_format],
                ["Constraints", problem.constraints],
              ].map(([h, v]) =>
                v ? (
                  <div key={h} className="mt-4">
                    <p className="font-semibold text-sm">{h}</p>
                    <p className="mt-1 whitespace-pre-line text-sm text-muted-foreground">{v}</p>
                  </div>
                ) : null
              )}
              {problem.samples.map((s, i) => (
                <div key={i} className="mt-4 grid sm:grid-cols-2 gap-3">
                  <div>
                    <p className="text-xs font-semibold mb-1">Sample input {i + 1}</p>
                    <pre className="rounded-lg bg-muted p-3 text-xs overflow-x-auto">{s.input}</pre>
                  </div>
                  <div>
                    <p className="text-xs font-semibold mb-1">Sample output {i + 1}</p>
                    <pre className="rounded-lg bg-muted p-3 text-xs overflow-x-auto">{s.output}</pre>
                  </div>
                </div>
              ))}
            </div>

            <div className="rounded-xl border bg-background shadow-sm flex flex-col min-h-[520px]">
              <div className="flex items-center justify-between gap-2 border-b p-3">
                <select
                  value={saved.dsa[pi].language}
                  onChange={(e) => setLang(pi, e.target.value as Lang)}
                  className="h-9 rounded-md border bg-background px-2 text-sm"
                  aria-label="Language"
                >
                  {LANGS.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.label}
                    </option>
                  ))}
                </select>
                <button
                  onClick={() => runCode(pi)}
                  disabled={running !== null}
                  className="h-9 px-4 rounded-md bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold flex items-center gap-1.5 disabled:opacity-60"
                >
                  {running === pi ? <Loader2 size={15} className="animate-spin" /> : <Play size={15} />}
                  Run sample tests
                </button>
              </div>

              <textarea
                value={saved.dsa[pi].code[saved.dsa[pi].language]}
                onChange={(e) => setCode(pi, e.target.value)}
                onKeyDown={(e) => {
                  // Tab inserts 4 spaces instead of leaving the editor
                  if (e.key === "Tab") {
                    e.preventDefault();
                    const el = e.currentTarget;
                    const { selectionStart: s, selectionEnd: en, value } = el;
                    const next = value.slice(0, s) + "    " + value.slice(en);
                    setCode(pi, next);
                    requestAnimationFrame(() => {
                      el.selectionStart = el.selectionEnd = s + 4;
                    });
                  }
                }}
                spellCheck={false}
                aria-label="Code editor"
                className="flex-1 min-h-[320px] w-full resize-none bg-slate-950 text-slate-100 font-mono text-sm leading-6 p-4 outline-none select-text"
              />

              <div className="border-t p-3 max-h-64 overflow-y-auto">
                {runResults[pi] === undefined && running !== pi && (
                  <p className="text-xs text-muted-foreground">
                    Run your code against the sample tests. Hidden tests are checked when you submit.
                  </p>
                )}
                {running === pi && (
                  <p className="text-xs text-muted-foreground flex items-center gap-2">
                    <Loader2 size={13} className="animate-spin" /> Running…
                  </p>
                )}
                {runResults[pi]?.map((r, i) => (
                  <div key={i} className="mb-3 last:mb-0 text-xs">
                    <p
                      className={cn(
                        "font-semibold",
                        r.status === "passed" ? "text-green-600" : "text-red-600"
                      )}
                    >
                      Sample {i + 1}: {STATUS_LABEL[r.status] || r.status}
                    </p>
                    {r.status !== "passed" && (
                      <div className="mt-1 grid sm:grid-cols-2 gap-2">
                        <div>
                          <p className="text-muted-foreground">Expected</p>
                          <pre className="rounded bg-muted p-2 overflow-x-auto">{r.expected}</pre>
                        </div>
                        <div>
                          <p className="text-muted-foreground">Your output</p>
                          <pre className="rounded bg-muted p-2 overflow-x-auto">
                            {r.stdout || r.stderr || "(no output)"}
                          </pre>
                        </div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Submit confirmation */}
      {confirmOpen && (
        <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-background border shadow-2xl p-6">
            <h3 className="text-lg font-bold">Submit assessment?</h3>
            <p className="mt-2 text-sm text-muted-foreground">
              You have answered {answeredCount.done} of {answeredCount.total} questions. You
              can&apos;t change your answers after submitting.
            </p>
            <div className="mt-6 flex justify-end gap-2">
              <button
                onClick={() => setConfirmOpen(false)}
                className="h-10 px-4 rounded-full border text-sm font-medium"
              >
                Keep working
              </button>
              <button
                onClick={() => submit()}
                className="h-10 px-5 rounded-full bg-green-600 hover:bg-green-700 text-white text-sm font-semibold"
              >
                Submit now
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default AssessmentPage;
