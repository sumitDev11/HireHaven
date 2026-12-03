"use client";
import { Job } from "@/type";
import React, { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import Cookies from "js-cookie";
import axios from "axios";
import { job_service } from "@/context/AppContext";
import { ArrowDownUp, Briefcase, MapPin, Search, SlidersHorizontal, X } from "lucide-react";
import Loading from "@/components/loading";
import JobCard from "@/components/job-card";
import { EmptyState, PageBackdrop, Skeleton } from "@/components/ui-kit";
import { cn } from "@/lib/utils";

const locations: string[] = [
  "Delhi",
  "Mumbai",
  "Bangalore",
  "Hyderabad",
  "Pune",
  "Kolkata",
  "Chennai",
  "Remote",
];
const JOB_TYPES = ["Full-time", "Part-time", "Contract", "Internship"];
const WORK_MODES = ["On-site", "Remote", "Hybrid"];

const FilterChip = ({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) => (
  <button
    type="button"
    onClick={onClick}
    aria-pressed={active}
    className={cn(
      "rounded-full border px-3.5 py-1.5 text-sm font-medium transition",
      active
        ? "border-transparent bg-gradient-to-r from-blue-600 to-violet-600 text-white shadow-md shadow-indigo-500/25"
        : "border-slate-200 dark:border-white/10 bg-white/70 dark:bg-slate-900/60 text-slate-700 dark:text-slate-300 hover:border-indigo-400"
    )}
  >
    {children}
  </button>
);

const JobsContent = () => {
  const searchParams = useSearchParams();
  const [loading, setLoading] = useState(true);
  const [jobs, setJobs] = useState<Job[]>([]);
  const [titleInput, setTitleInput] = useState(searchParams.get("title") || "");
  const [title, setTitle] = useState(searchParams.get("title") || "");
  const [location, setLocation] = useState(searchParams.get("location") || "");
  const [jobType, setJobType] = useState("");
  const [workMode, setWorkMode] = useState("");
  const [sort, setSort] = useState<"newest" | "salary">("newest");

  const token = Cookies.get("token");

  // Debounce the search box so we don't call the API on every keystroke
  useEffect(() => {
    const id = setTimeout(() => setTitle(titleInput.trim()), 400);
    return () => clearTimeout(id);
  }, [titleInput]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      setLoading(true);
      try {
        const { data } = await axios.get(
          `${job_service}/api/job/all?title=${encodeURIComponent(title)}&location=${encodeURIComponent(location)}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        if (!cancelled) setJobs(data);
      } catch (error) {
        console.log(error);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [title, location, token]);

  // job type / work mode / sort are applied in the browser
  const visible = useMemo(() => {
    let list = jobs.filter(
      (j) => (!jobType || j.job_type === jobType) && (!workMode || j.work_location === workMode)
    );
    list = [...list].sort((a, b) =>
      sort === "salary"
        ? Number(b.salary || 0) - Number(a.salary || 0)
        : new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    );
    return list;
  }, [jobs, jobType, workMode, sort]);

  const activeCount = [title, location, jobType, workMode].filter(Boolean).length;
  const clearAll = () => {
    setTitleInput("");
    setTitle("");
    setLocation("");
    setJobType("");
    setWorkMode("");
  };

  return (
    <PageBackdrop>
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6">
        {/* ---------- header ---------- */}
        <div className="text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-indigo-200 dark:border-indigo-500/30 bg-white/70 dark:bg-indigo-500/10 px-4 py-1.5 text-sm font-medium text-indigo-700 dark:text-indigo-300">
            <Briefcase size={14} /> Find work you&apos;ll love
          </span>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl">
            Explore{" "}
            <span className="bg-gradient-to-r from-blue-600 via-indigo-500 to-violet-500 bg-clip-text text-transparent">
              opportunities
            </span>
          </h1>
          <p className="mt-3 text-muted-foreground">
            Search open roles, filter by what matters to you and apply in one click.
          </p>
        </div>

        {/* ---------- search + filters panel ---------- */}
        <div className="mx-auto mt-8 max-w-4xl rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-slate-900/70 p-3 shadow-[0_20px_60px_-25px_rgba(79,70,229,0.35)] backdrop-blur">
          <div className="flex flex-col gap-2 sm:flex-row">
            <label className="flex h-12 w-full items-center gap-2 rounded-2xl bg-slate-50 dark:bg-slate-800/60 px-4 sm:flex-1">
              <Search size={18} className="shrink-0 text-indigo-500" />
              <input
                value={titleInput}
                onChange={(e) => setTitleInput(e.target.value)}
                placeholder="Job title, skill or keyword"
                aria-label="Search jobs"
                className="w-full bg-transparent text-sm outline-none placeholder:text-muted-foreground"
              />
              {titleInput && (
                <button onClick={() => setTitleInput("")} aria-label="Clear search" className="text-muted-foreground hover:text-foreground">
                  <X size={16} />
                </button>
              )}
            </label>
            <label className="flex h-12 items-center gap-2 rounded-2xl bg-slate-50 dark:bg-slate-800/60 px-4 sm:w-56">
              <MapPin size={18} className="shrink-0 text-indigo-500" />
              <select
                value={location}
                onChange={(e) => setLocation(e.target.value)}
                aria-label="Location"
                className="w-full bg-transparent text-sm outline-none"
              >
                <option value="" className="bg-white text-black dark:bg-slate-900 dark:text-white">All locations</option>
                {locations.map((l) => (
                  <option key={l} value={l} className="bg-white text-black dark:bg-slate-900 dark:text-white">
                    {l}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2 px-1">
            <span className="mr-1 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">
              <SlidersHorizontal size={13} /> Type
            </span>
            {JOB_TYPES.map((t) => (
              <FilterChip key={t} active={jobType === t} onClick={() => setJobType(jobType === t ? "" : t)}>
                {t}
              </FilterChip>
            ))}
            <span className="mx-1 hidden h-5 w-px bg-slate-200 dark:bg-white/10 sm:block" />
            {WORK_MODES.map((m) => (
              <FilterChip key={m} active={workMode === m} onClick={() => setWorkMode(workMode === m ? "" : m)}>
                {m}
              </FilterChip>
            ))}
          </div>
        </div>

        {/* ---------- results bar ---------- */}
        <div className="mt-10 flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-sm text-muted-foreground">
              {loading ? "Searching…" : (
                <>
                  <b className="text-foreground">{visible.length}</b> {visible.length === 1 ? "job" : "jobs"} found
                </>
              )}
            </p>
            {activeCount > 0 && (
              <>
                {[
                  title && { label: `"${title}"`, clear: () => { setTitleInput(""); setTitle(""); } },
                  location && { label: location, clear: () => setLocation("") },
                  jobType && { label: jobType, clear: () => setJobType("") },
                  workMode && { label: workMode, clear: () => setWorkMode("") },
                ]
                  .filter(Boolean)
                  .map((f: any) => (
                    <span key={f.label} className="inline-flex items-center gap-1 rounded-full bg-indigo-50 dark:bg-indigo-500/15 px-2.5 py-1 text-xs font-medium text-indigo-700 dark:text-indigo-300">
                      {f.label}
                      <button onClick={f.clear} aria-label={`Remove ${f.label}`} className="rounded-full hover:bg-indigo-100 dark:hover:bg-indigo-500/25">
                        <X size={12} />
                      </button>
                    </span>
                  ))}
                <button onClick={clearAll} className="text-xs font-semibold text-indigo-600 dark:text-indigo-300 hover:underline">
                  Clear all
                </button>
              </>
            )}
          </div>
          <label className="inline-flex items-center gap-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white/70 dark:bg-slate-900/60 px-3 h-10 text-sm">
            <ArrowDownUp size={15} className="text-muted-foreground" />
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value as "newest" | "salary")}
              aria-label="Sort jobs"
              className="bg-transparent outline-none"
            >
              <option value="newest" className="bg-white text-black dark:bg-slate-900 dark:text-white">Newest first</option>
              <option value="salary" className="bg-white text-black dark:bg-slate-900 dark:text-white">Highest salary</option>
            </select>
          </label>
        </div>

        {/* ---------- grid ---------- */}
        <div className="mt-5">
          {loading ? (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-slate-900 p-5">
                  <div className="flex gap-3">
                    <Skeleton className="h-14 w-14 rounded-2xl" />
                    <div className="flex-1 space-y-2">
                      <Skeleton className="h-5 w-3/4" />
                      <Skeleton className="h-4 w-1/2" />
                    </div>
                  </div>
                  <div className="mt-4 flex gap-2">
                    <Skeleton className="h-6 w-20 rounded-full" />
                    <Skeleton className="h-6 w-20 rounded-full" />
                  </div>
                  <Skeleton className="mt-5 h-7 w-28" />
                  <Skeleton className="mt-5 h-10 w-full" />
                </div>
              ))}
            </div>
          ) : visible.length > 0 ? (
            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
              {visible.map((job) => (
                <JobCard job={job} key={job.job_id} />
              ))}
            </div>
          ) : (
            <div className="rounded-3xl border border-dashed border-slate-300 dark:border-white/10 bg-white/60 dark:bg-slate-900/40">
              <EmptyState
                icon={Briefcase}
                title="No jobs match your search"
                text="Try a different keyword, another location, or remove some filters."
                action={
                  activeCount > 0 ? (
                    <button
                      onClick={clearAll}
                      className="rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-5 h-10 text-sm font-semibold text-white"
                    >
                      Clear all filters
                    </button>
                  ) : undefined
                }
              />
            </div>
          )}
        </div>
      </div>
    </PageBackdrop>
  );
};

const JobsPage = () => (
  <Suspense fallback={<Loading />}>
    <JobsContent />
  </Suspense>
);

export default JobsPage;
