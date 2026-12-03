"use client";
import { Application } from "@/type";
import {
  ArrowUpRight,
  Briefcase,
  CalendarClock,
  Check,
  ClipboardList,
  Search,
  Video,
  X,
} from "lucide-react";
import Link from "next/link";
import React from "react";
import { formatDateTime, statusStyle } from "@/lib/application-status";
import { EmptyState, SectionCard, formatSalary, timeAgo } from "@/components/ui-kit";
import { cn } from "@/lib/utils";

interface AppliedJobsProps {
  applications: Application[];
}

const STEPS = ["Applied", "Shortlisted", "Assessment", "Interview", "Hired"];

/** Which step the application has reached (0-4), and whether it was rejected there. */
const progressOf = (a: Application): { step: number; rejected: boolean } => {
  switch (a.status) {
    case "Submitted":
      return { step: 0, rejected: false };
    case "Shortlisted":
      return { step: a.oa_submitted_at ? 2 : 1, rejected: false };
    case "OA Passed":
      return { step: 3, rejected: false };
    case "Interview Scheduled":
      return { step: 3, rejected: false };
    case "Hired":
      return { step: 4, rejected: false };
    case "Rejected":
      return {
        // rejected after interview / after the assessment / at resume screening
        step: a.interview_at ? 3 : a.oa_submitted_at ? 2 : 1,
        rejected: true,
      };
    default:
      return { step: 0, rejected: false };
  }
};

const Tracker = ({ a }: { a: Application }) => {
  const { step, rejected } = progressOf(a);
  return (
    <div className="mt-4 flex items-start">
      {STEPS.map((s, i) => {
        const done = i < step || (i === step && a.status === "Hired");
        const current = i === step && a.status !== "Hired";
        const failed = rejected && i === step;
        return (
          <React.Fragment key={s}>
            <div className="flex w-14 flex-col items-center gap-1 sm:w-16">
              <span
                className={cn(
                  "flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold transition",
                  failed && "bg-red-500 text-white",
                  !failed && done && "bg-gradient-to-br from-blue-600 to-violet-600 text-white",
                  !failed && current && "bg-white dark:bg-slate-900 text-indigo-600 ring-2 ring-indigo-600",
                  !failed && !done && !current && "bg-slate-200 dark:bg-slate-700 text-slate-400"
                )}
              >
                {failed ? <X size={12} strokeWidth={3} /> : done ? <Check size={12} strokeWidth={3} /> : i + 1}
              </span>
              <span
                className={cn(
                  "text-center text-[10px] leading-tight sm:text-[11px]",
                  failed ? "font-semibold text-red-600" : i <= step ? "font-medium text-foreground" : "text-muted-foreground"
                )}
              >
                {s}
              </span>
            </div>
            {i < STEPS.length - 1 && (
              <span
                className={cn(
                  "mt-3 h-0.5 flex-1 rounded-full",
                  i < step ? "bg-gradient-to-r from-blue-600 to-violet-600" : "bg-slate-200 dark:bg-slate-700"
                )}
              />
            )}
          </React.Fragment>
        );
      })}
    </div>
  );
};

const AppliedJobs: React.FC<AppliedJobsProps> = ({ applications }) => {
  const total = applications.length;
  const inProgress = applications.filter((a) => !["Rejected", "Hired"].includes(a.status)).length;
  const interviews = applications.filter((a) => a.status === "Interview Scheduled").length;
  const offers = applications.filter((a) => a.status === "Hired").length;

  return (
    <SectionCard
      icon={Briefcase}
      title="Your applications"
      subtitle={total ? `${total} job${total === 1 ? "" : "s"} applied` : "Track every step of your job search"}
      action={
        <Link
          href="/jobs"
          className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 px-3 text-sm font-semibold transition hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-300"
        >
          <Search size={14} /> Find jobs
        </Link>
      }
    >
      {total > 0 && (
        <div className="mb-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: "Applied", value: total, cls: "from-blue-500 to-indigo-600" },
            { label: "In progress", value: inProgress, cls: "from-amber-400 to-orange-500" },
            { label: "Interviews", value: interviews, cls: "from-violet-500 to-purple-600" },
            { label: "Offers", value: offers, cls: "from-emerald-500 to-green-600" },
          ].map((s) => (
            <div key={s.label} className="relative overflow-hidden rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-slate-900 p-3">
              <div className={cn("absolute -right-4 -top-4 h-14 w-14 rounded-full bg-gradient-to-br opacity-20", s.cls)} />
              <p className="text-2xl font-extrabold">{s.value}</p>
              <p className="text-xs text-muted-foreground">{s.label}</p>
            </div>
          ))}
        </div>
      )}

      {total > 0 ? (
        <div className="space-y-4">
          {applications.map((a) => {
            const st = statusStyle(a.status);
            const StatusIcon = st.icon;
            const interviewUpcoming =
              a.interview_at && new Date(a.interview_at).getTime() > Date.now() - 2 * 3600_000;

            return (
              <div
                key={a.application_id}
                className="rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-slate-900 p-4 transition hover:border-indigo-300 hover:shadow-[0_12px_30px_-18px_rgba(79,70,229,0.5)] sm:p-5"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <Link href={`/jobs/${a.job_id}`} className="group inline-flex items-center gap-1">
                      <h3 className="text-base font-bold group-hover:text-indigo-600 dark:group-hover:text-indigo-300 sm:text-lg">
                        {a.job_title}
                      </h3>
                      <ArrowUpRight size={15} className="text-muted-foreground group-hover:text-indigo-500" />
                    </Link>
                    <p className="mt-0.5 text-xs text-muted-foreground">
                      {a.job_location ? `${a.job_location} · ` : ""}
                      {formatSalary(a.job_salary)} · Applied {timeAgo(a.applied_at)}
                    </p>
                  </div>
                  <span className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${st.badge}`}>
                    <StatusIcon size={13} /> {st.label}
                  </span>
                </div>

                <Tracker a={a} />

                {a.oa_score != null && (
                  <p className="mt-3 text-xs text-muted-foreground">
                    Assessment score: <b className="text-foreground">{a.oa_score}/100</b>
                  </p>
                )}

                {/* next step */}
                {a.status === "Shortlisted" && a.oa_token && (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-gradient-to-r from-indigo-50 to-violet-50 dark:from-indigo-500/10 dark:to-violet-500/10 p-3">
                    <p className="text-sm font-medium">🎉 You&apos;re shortlisted — complete the online assessment.</p>
                    <Link
                      href={`/assessment/${a.oa_token}`}
                      className="hh-shine inline-flex h-9 items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-4 text-sm font-semibold text-white"
                    >
                      <ClipboardList size={15} /> Take assessment
                    </Link>
                  </div>
                )}
                {a.status === "OA Passed" && a.interview_token && (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-teal-50 dark:bg-teal-500/10 p-3">
                    <p className="text-sm font-medium">✅ You cleared the assessment — choose your interview time.</p>
                    <Link
                      href={`/interview/${a.interview_token}`}
                      className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-teal-600 px-4 text-sm font-semibold text-white hover:bg-teal-700"
                    >
                      <CalendarClock size={15} /> Pick a slot
                    </Link>
                  </div>
                )}
                {a.status === "Interview Scheduled" && a.interview_at && (
                  <div className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-violet-50 dark:bg-violet-500/10 p-3">
                    <p className="text-sm font-medium">
                      📅 Interview on <b>{formatDateTime(a.interview_at)}</b>
                    </p>
                    {interviewUpcoming && a.interview_link && (
                      <a
                        href={a.interview_link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-violet-600 px-4 text-sm font-semibold text-white hover:bg-violet-700"
                      >
                        <Video size={15} /> Join interview
                      </a>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ) : (
        <EmptyState
          icon={Briefcase}
          title="No applications yet"
          text="Find a role you like and apply in one click — you can track every step here."
          action={
            <Link
              href="/jobs"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-5 text-sm font-semibold text-white"
            >
              <Search size={15} /> Browse jobs
            </Link>
          }
        />
      )}
    </SectionCard>
  );
};

export default AppliedJobs;
