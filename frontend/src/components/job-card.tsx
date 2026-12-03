"use client";
import { useAppData } from "@/context/AppContext";
import { Job } from "@/type";
import React, { useEffect, useState } from "react";
import {
  ArrowUpRight,
  Briefcase,
  CheckCircle2,
  Clock,
  Laptop,
  MapPin,
} from "lucide-react";
import Link from "next/link";
import { Chip, formatSalary, timeAgo } from "./ui-kit";

interface JobCardProps {
  job: Job;
}

const JobCard: React.FC<JobCardProps> = ({ job }) => {
  const { user, btnLoading, applyJob, applications } = useAppData();
  const [applied, setApplied] = useState(false);

  useEffect(() => {
    if (applications && job.job_id) {
      setApplied(applications.some((item: any) => item.job_id === job.job_id));
    }
  }, [applications, job.job_id]);

  const closed = job.is_active === false;

  return (
    <div className="group relative rounded-3xl p-[1.5px] bg-slate-200/80 dark:bg-white/10 transition-all duration-300 hover:-translate-y-1 hover:bg-gradient-to-br hover:from-blue-500 hover:to-violet-500 hover:shadow-[0_24px_50px_-20px_rgba(79,70,229,0.55)]">
      <div className="flex h-full flex-col rounded-[calc(1.5rem-1.5px)] bg-white dark:bg-slate-900 p-5">
        {/* header */}
        <div className="flex items-start gap-3.5">
          <Link
            href={`/company/${job.company_id}`}
            className="h-14 w-14 shrink-0 overflow-hidden rounded-2xl border border-slate-200 dark:border-white/10 bg-white shadow-sm transition-transform group-hover:scale-105"
            aria-label={job.company_name}
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={job.company_logo} alt="" className="h-full w-full object-cover" />
          </Link>
          <div className="min-w-0 flex-1">
            <Link href={`/jobs/${job.job_id}`} className="block">
              <h3 className="line-clamp-2 text-lg font-bold leading-snug transition-colors group-hover:text-indigo-600 dark:group-hover:text-indigo-400">
                {job.title}
              </h3>
            </Link>
            <Link
              href={`/company/${job.company_id}`}
              className="mt-0.5 block truncate text-sm text-muted-foreground hover:text-foreground"
            >
              {job.company_name}
            </Link>
          </div>
        </div>

        {/* chips */}
        <div className="mt-4 flex flex-wrap gap-1.5">
          {job.location && <Chip icon={MapPin}>{job.location}</Chip>}
          {job.job_type && <Chip icon={Briefcase}>{job.job_type}</Chip>}
          {job.work_location && (
            <Chip
              icon={Laptop}
              className={
                job.work_location === "Remote"
                  ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                  : undefined
              }
            >
              {job.work_location}
            </Chip>
          )}
        </div>

        {/* salary + date */}
        <div className="mt-4 flex items-end justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-wide text-muted-foreground">Salary</p>
            <p className="text-lg font-extrabold bg-gradient-to-r from-blue-600 to-violet-600 bg-clip-text text-transparent">
              {formatSalary(job.salary)}
            </p>
          </div>
          {job.created_at && (
            <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
              <Clock size={12} /> {timeAgo(job.created_at)}
            </span>
          )}
        </div>

        {/* actions */}
        <div className="mt-5 flex gap-2 border-t border-slate-100 dark:border-white/5 pt-4">
          <Link
            href={`/jobs/${job.job_id}`}
            className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-200 dark:border-white/10 text-sm font-semibold transition hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-300"
          >
            View details <ArrowUpRight size={15} />
          </Link>

          {user?.role === "jobseeker" &&
            (applied ? (
              <span className="inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 text-sm font-semibold text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 size={15} /> Applied
              </span>
            ) : (
              !closed && (
                <button
                  disabled={btnLoading}
                  onClick={() => applyJob(job.job_id)}
                  className="hh-shine inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-sm font-semibold text-white shadow-md shadow-indigo-500/25 transition hover:shadow-lg disabled:opacity-60"
                >
                  <Briefcase size={15} /> Easy Apply
                </button>
              )
            ))}
        </div>

        {closed && (
          <p className="mt-3 rounded-xl bg-red-50 dark:bg-red-500/10 px-3 py-2 text-center text-sm font-medium text-red-600 dark:text-red-400">
            Position closed
          </p>
        )}
      </div>
    </div>
  );
};

export default JobCard;
