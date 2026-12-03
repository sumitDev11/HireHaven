"use client";
import { job_service, utils_service } from "@/context/AppContext";
import { Application } from "@/type";
import axios from "axios";
import Cookies from "js-cookie";
import {
  CalendarClock,
  ChevronDown,
  FileText,
  Loader2,
  ShieldAlert,
  ShieldCheck,
  ShieldX,
  Sparkles,
  UserRound,
  Video,
} from "lucide-react";
import Link from "next/link";
import React, { useState } from "react";
import toast from "react-hot-toast";
import {
  APPLICATION_STATUSES,
  formatDateTime,
  statusStyle,
} from "@/lib/application-status";
import { cn } from "@/lib/utils";

const ScoreBar = ({ label, score, mark }: { label: string; score: number; mark?: number }) => (
  <div>
    <div className="flex justify-between text-xs mb-1">
      <span className="text-muted-foreground">{label}</span>
      <span className="font-semibold">
        {score}/100{mark !== undefined && <span className="text-muted-foreground font-normal"> (need {mark})</span>}
      </span>
    </div>
    <div className="h-2 rounded-full bg-muted overflow-hidden">
      <div
        className={cn(
          "h-full rounded-full",
          mark === undefined ? "bg-blue-600" : score >= mark ? "bg-green-600" : "bg-red-500"
        )}
        style={{ width: `${Math.max(2, score)}%` }}
      />
    </div>
  </div>
);

/** ISO -> "YYYY-MM-DDTHH:mm" in the viewer's local time (for datetime-local inputs) */
const toLocalInput = (iso: string) => {
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(
    d.getMinutes()
  )}`;
};

const SECTION_LABEL: Record<string, string> = {
  technical: "Technical",
  aptitude: "Aptitude",
  reasoning: "Reasoning",
};

const ApplicantCard = ({
  app,
  shortlistThreshold,
  passMark,
  onChanged,
}: {
  app: Application;
  shortlistThreshold?: number;
  passMark?: number;
  onChanged: () => void;
}) => {
  const [status, setStatus] = useState("");
  const [busy, setBusy] = useState<"" | "status" | "screen" | "reschedule">("");
  const [rescheduling, setRescheduling] = useState(false);
  const [newTime, setNewTime] = useState("");
  const [note, setNote] = useState("");
  const [open, setOpen] = useState(false);
  const st = statusStyle(app.status);
  const StatusIcon = st.icon;
  const auth = { headers: { Authorization: `Bearer ${Cookies.get("token")}` } };

  const updateStatus = async () => {
    if (!status) return toast.error("Choose a status first");
    setBusy("status");
    try {
      const { data } = await axios.put(
        `${job_service}/api/job/application/update/${app.application_id}`,
        { status },
        auth
      );
      toast.success(data.message);
      setStatus("");
      onChanged();
    } catch (e: any) {
      toast.error(e.response?.data?.message || "Update failed");
    } finally {
      setBusy("");
    }
  };

  const screen = async () => {
    setBusy("screen");
    try {
      await axios.post(`${job_service}/api/job/application/${app.application_id}/screen`, {}, auth);
      toast.success("AI screening complete");
      onChanged();
    } catch (e: any) {
      toast.error(e.response?.data?.message || "Screening failed");
    } finally {
      setBusy("");
    }
  };

  const openReschedule = () => {
    setNewTime(app.interview_at ? toLocalInput(app.interview_at) : "");
    setNote("");
    setRescheduling(true);
  };

  const saveReschedule = async () => {
    const when = new Date(newTime);
    if (!newTime || isNaN(when.getTime())) return toast.error("Choose a date and time");
    setBusy("reschedule");
    try {
      const { data } = await axios.put(
        `${job_service}/api/job/application/${app.application_id}/interview`,
        { interview_at: when.toISOString(), note },
        auth
      );
      toast.success(data.message);
      setRescheduling(false);
      onChanged();
    } catch (e: any) {
      toast.error(e.response?.data?.message || "Could not reschedule");
    } finally {
      setBusy("");
    }
  };

  const fb = app.resume_feedback;
  const oa = app.oa_result;

  return (
    <div className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-slate-900 p-4 transition hover:border-indigo-300 hover:shadow-[0_14px_34px_-20px_rgba(79,70,229,0.55)] sm:p-5">
      <div className="flex items-start justify-between gap-3 flex-wrap">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-600 to-violet-600 text-base font-bold uppercase text-white shadow-md shadow-indigo-500/20">
            {app.applicant_email.charAt(0)}
          </span>
          <div className="min-w-0">
            <p className="truncate font-semibold">{app.applicant_email}</p>
            <p className="text-xs text-muted-foreground">
              Applied {formatDateTime(app.applied_at)}
              {app.subscribed && (
                <span className="ml-2 inline-flex items-center rounded-full bg-amber-50 dark:bg-amber-500/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-700 dark:text-amber-300">
                  ★ Premium
                </span>
              )}
            </p>
          </div>
        </div>
        <span
          className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-medium ${st.badge}`}
        >
          <StatusIcon size={13} /> {st.label}
        </span>
      </div>

      {/* Scores */}
      <div className="mt-4 grid sm:grid-cols-2 gap-4">
        {app.resume_score != null ? (
          <ScoreBar label="AI resume match" score={app.resume_score} mark={shortlistThreshold} />
        ) : app.status === "Submitted" ? (
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <Loader2 size={13} className="animate-spin" /> AI screening in progress…
            <button
              onClick={screen}
              disabled={busy !== ""}
              className="ml-auto inline-flex items-center gap-1 text-blue-600 font-medium hover:underline disabled:opacity-50"
            >
              <Sparkles size={13} /> {busy === "screen" ? "Screening…" : "Run now"}
            </button>
          </div>
        ) : null}

        {app.oa_score != null ? (
          <ScoreBar label="Online Assessment" score={app.oa_score} mark={passMark} />
        ) : app.status === "Shortlisted" ? (
          <p className="text-xs text-muted-foreground">
            {app.oa_started_at ? "OA in progress…" : "OA link sent — waiting for candidate"}
          </p>
        ) : null}
      </div>

      {(app.interview_at || app.status === "OA Passed") && (
        <div className="mt-4 p-3 rounded-lg bg-violet-50 dark:bg-violet-950/30 border border-violet-200 dark:border-violet-900 text-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>
              {app.interview_at ? (
                <>
                  📅 Interview: <b>{formatDateTime(app.interview_at)}</b>
                </>
              ) : (
                <>⏳ Passed the OA — no interview time yet</>
              )}
            </span>
            <div className="flex items-center gap-4">
              {app.interview_link && app.interview_at && (
                <a
                  href={app.interview_link}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-violet-700 dark:text-violet-300 font-semibold hover:underline"
                >
                  <Video size={15} /> Join
                </a>
              )}
              {!rescheduling && ["OA Passed", "Interview Scheduled"].includes(app.status) && (
                <button
                  onClick={openReschedule}
                  className="inline-flex items-center gap-1.5 text-violet-700 dark:text-violet-300 font-semibold hover:underline"
                >
                  <CalendarClock size={15} /> {app.interview_at ? "Reschedule" : "Schedule interview"}
                </button>
              )}
            </div>
          </div>

          {rescheduling && (
            <div className="mt-3 pt-3 border-t border-violet-200 dark:border-violet-900 space-y-3">
              <label className="block">
                <span className="text-xs font-medium">New date &amp; time</span>
                <input
                  type="datetime-local"
                  value={newTime}
                  min={toLocalInput(new Date(Date.now() + 15 * 60000).toISOString())}
                  onChange={(e) => setNewTime(e.target.value)}
                  className="mt-1 block h-10 w-full sm:w-auto rounded-lg border bg-background px-2 text-sm"
                />
              </label>
              <label className="block">
                <span className="text-xs font-medium">Message to candidate (optional)</span>
                <textarea
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  maxLength={1000}
                  rows={2}
                  placeholder="e.g. Sorry, I have a clash at the original time."
                  className="mt-1 block w-full rounded-lg border bg-background px-3 py-2 text-sm"
                />
              </label>
              <div className="flex justify-end gap-2">
                <button
                  onClick={() => setRescheduling(false)}
                  className="h-9 px-4 rounded-full border text-sm font-medium bg-background"
                >
                  Cancel
                </button>
                <button
                  onClick={saveReschedule}
                  disabled={busy !== "" || !newTime}
                  className="h-9 px-4 rounded-full bg-violet-600 hover:bg-violet-700 text-white text-sm font-semibold disabled:opacity-60"
                >
                  {busy === "reschedule" ? "Saving…" : "Save & email candidate"}
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Proctoring summary */}
      {app.oa_started_at && (
        <div className="mt-3">
          {app.proctor_terminated ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300 px-3 py-1 text-xs font-semibold">
              <ShieldX size={13} /> OA terminated — repeated proctoring violations
            </span>
          ) : (app.proctor_warnings ?? 0) > 0 ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-300 px-3 py-1 text-xs font-semibold">
              <ShieldAlert size={13} /> {app.proctor_warnings} proctoring warning
              {app.proctor_warnings === 1 ? "" : "s"}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300 px-3 py-1 text-xs font-semibold">
              <ShieldCheck size={13} /> Clean proctoring — no warnings
            </span>
          )}
        </div>
      )}

      {(fb || oa || (app.proctor_events?.length ?? 0) > 0) && (
        <button
          onClick={() => setOpen((o) => !o)}
          className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-blue-600"
          aria-expanded={open}
        >
          <ChevronDown size={14} className={cn("transition-transform", open && "rotate-180")} />
          {open ? "Hide" : "Show"}{" "}AI &amp; proctoring report
        </button>
      )}

      {open && (
        <div className="mt-3 space-y-4 text-sm">
          {(app.proctor_events?.length ?? 0) > 0 && (
            <div className="rounded-lg bg-muted/50 p-3">
              <p className="font-medium flex items-center gap-1.5">
                <ShieldAlert size={14} /> Proctoring log
                <span className="text-xs font-normal text-muted-foreground">
                  ({app.proctor_warnings ?? 0} warning{app.proctor_warnings === 1 ? "" : "s"}
                  {app.proctor_terminated ? ", terminated" : ""})
                </span>
              </p>
              <ul className="mt-2 space-y-2">
                {app.proctor_events!.map((ev, i) => (
                  <li key={i} className="flex items-start gap-3 text-xs">
                    {ev.snapshot ? (
                      <a href={ev.snapshot} target="_blank" rel="noopener noreferrer" className="shrink-0">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={ev.snapshot}
                          alt={`Camera snapshot: ${ev.label}`}
                          className="h-12 w-16 rounded object-cover border"
                        />
                      </a>
                    ) : (
                      <span className="h-12 w-16 shrink-0 rounded border bg-background flex items-center justify-center text-muted-foreground">
                        —
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className={cn("font-semibold", ev.counted ? "text-red-600" : "text-foreground")}>
                        {ev.counted ? `Warning ${ev.warning_no}: ` : ""}
                        {ev.label}
                      </p>
                      <p className="text-muted-foreground">
                        {new Date(ev.at).toLocaleTimeString(undefined, {
                          hour: "numeric",
                          minute: "2-digit",
                          second: "2-digit",
                        })}
                        {ev.detail ? ` · ${ev.detail}` : ""}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {fb && (
            <div className="rounded-lg bg-muted/50 p-3">
              <p className="font-medium">Resume screening</p>
              <p className="mt-1 text-muted-foreground">{fb.summary}</p>
              {fb.matched_skills?.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {fb.matched_skills.map((s) => (
                    <span key={s} className="px-2 py-0.5 rounded-full text-xs bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-300">
                      ✓ {s}
                    </span>
                  ))}
                </div>
              )}
              {fb.missing_skills?.length > 0 && (
                <div className="mt-2 flex flex-wrap gap-1">
                  {fb.missing_skills.map((s) => (
                    <span key={s} className="px-2 py-0.5 rounded-full text-xs bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-300">
                      ✗ {s}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}
          {oa && (
            <div className="rounded-lg bg-muted/50 p-3">
              <p className="font-medium">Online Assessment{oa.late && " (submitted late)"}</p>
              <div className="mt-2 grid grid-cols-2 sm:grid-cols-3 gap-2 text-xs">
                {Object.entries(oa.sections || {}).map(([k, v]) => (
                  <div key={k} className="rounded-md bg-background border p-2">
                    <p className="text-muted-foreground">{SECTION_LABEL[k] || k}</p>
                    <p className="font-semibold">
                      {v.correct}/{v.total} correct
                    </p>
                  </div>
                ))}
                {(oa.dsa || []).map((d, i) => (
                  <div key={i} className="rounded-md bg-background border p-2">
                    <p className="text-muted-foreground truncate">DSA {i + 1} · {d.language}</p>
                    <p className="font-semibold">
                      {d.status === "runner_error" ? (
                        <span className="text-amber-600">Not graded (runner offline)</span>
                      ) : (
                        <>
                          {d.passed}/{d.total} tests
                        </>
                      )}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="mt-4 flex flex-wrap gap-2 text-sm">
        <Link
          target="_blank"
          href={`${utils_service}/api/utils/download?url=${encodeURIComponent(app.resume)}`}
          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 px-3 font-semibold transition hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-300"
        >
          <FileText size={14} /> View resume
        </Link>
        <Link
          target="_blank"
          href={`/account/${app.applicant_id}`}
          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 px-3 font-semibold transition hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-300"
        >
          <UserRound size={14} /> View profile
        </Link>
      </div>

      {/* Manual override */}
      <div className="mt-4 flex gap-2 border-t border-slate-100 dark:border-white/5 pt-4">
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="h-10 flex-1 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800/60 px-3 text-sm outline-none focus:border-indigo-400"
          aria-label="Update status"
        >
          <option value="">Change status manually…</option>
          {APPLICATION_STATUSES.filter((s) => s !== app.status).map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
        <button
          onClick={updateStatus}
          disabled={busy !== "" || !status}
          className="h-10 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-5 text-sm font-semibold text-white shadow-md shadow-indigo-500/20 disabled:opacity-50"
        >
          {busy === "status" ? "Updating…" : "Update"}
        </button>
      </div>
    </div>
  );
};

export default ApplicantCard;
