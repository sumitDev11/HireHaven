"use client";
import Loading from "@/components/loading";
import { job_service, useAppData } from "@/context/AppContext";
import HiringSettings from "@/components/hiring-settings";
import ApplicantCard from "@/components/applicant-card";
import { APPLICATION_STATUSES, statusStyle } from "@/lib/application-status";
import { Application, Job } from "@/type";
import axios from "axios";
import {
  ArrowLeft,
  Briefcase,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock,
  FileText,
  Inbox,
  Laptop,
  LogIn,
  MapPin,
  ShieldCheck,
  Sparkles,
  UserCog,
  Users,
} from "lucide-react";
import { useParams, useRouter } from "next/navigation";
import React, { useEffect, useState } from "react";
import Cookies from "js-cookie";
import Link from "next/link";
import {
  Chip,
  EmptyState,
  IconTile,
  PageBackdrop,
  SectionCard,
  formatSalary,
  timeAgo,
} from "@/components/ui-kit";
import { cn } from "@/lib/utils";

const Fact = ({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: React.ReactNode }) => (
  <div className="flex items-center gap-3 py-2.5">
    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 dark:bg-indigo-500/15 text-indigo-600 dark:text-indigo-300">
      <Icon size={17} />
    </span>
    <div className="min-w-0">
      <p className="text-xs text-muted-foreground">{label}</p>
      <p className="truncate text-sm font-semibold">{value}</p>
    </div>
  </div>
);

const JobPage = () => {
  const { id } = useParams();
  const { user, applyJob, applications, btnLoading } = useAppData();
  const router = useRouter();

  const [job, setJob] = useState<Job | null>(null);
  const [applied, setApplied] = useState(false);
  const [loading, setLoading] = useState(true);
  const [jobApplications, setJobApplications] = useState<Application[]>([]);
  const [filterStatus, setFilterStatus] = useState("All");
  const token = Cookies.get("token");

  useEffect(() => {
    if (applications && id) {
      setApplied(applications.some((item: any) => item.job_id.toString() === id));
    }
  }, [applications, id]);

  useEffect(() => {
    (async () => {
      try {
        const { data } = await axios.get(`${job_service}/api/job/${id}`);
        setJob(data);
      } catch (error) {
        console.log(error);
      } finally {
        setLoading(false);
      }
    })();
  }, [id]);

  async function fetchJobApplications() {
    try {
      const { data } = await axios.get(`${job_service}/api/job/application/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setJobApplications(data);
    } catch (error) {
      console.log(error);
    }
  }

  const isOwner = !!(user && job && user.user_id === job.posted_by_recuriter_id);

  useEffect(() => {
    if (!isOwner) return;
    fetchJobApplications();
    // AI screening / OA grading happen in the background: refresh every 20 s
    const t = setInterval(fetchJobApplications, 20000);
    return () => clearInterval(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isOwner]);

  const filteredApplications =
    filterStatus === "All" ? jobApplications : jobApplications.filter((a) => a.status === filterStatus);

  if (loading) return <Loading />;
  if (!job) {
    return (
      <PageBackdrop>
        <div className="mx-auto max-w-3xl px-4 py-16">
          <SectionCard>
            <EmptyState icon={Briefcase} title="Job not found" text="This job may have been removed." />
          </SectionCard>
        </div>
      </PageBackdrop>
    );
  }

  /* ---------------- apply panel content ---------------- */
  const applyArea = (() => {
    if (isOwner) {
      return (
        <div className="rounded-2xl bg-indigo-50 dark:bg-indigo-500/10 p-4 text-sm">
          <p className="flex items-center gap-2 font-semibold text-indigo-700 dark:text-indigo-300">
            <UserCog size={16} /> You posted this job
          </p>
          <p className="mt-1 text-muted-foreground">
            {jobApplications.length} application{jobApplications.length === 1 ? "" : "s"} so far. Manage them below.
          </p>
        </div>
      );
    }
    if (!user) {
      return (
        <Link
          href="/login"
          className="hh-shine flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 font-semibold text-white shadow-lg shadow-indigo-500/25"
        >
          <LogIn size={18} /> Sign in to apply
        </Link>
      );
    }
    if (user.role !== "jobseeker") return null;
    if (applied) {
      return (
        <div className="space-y-2">
          <div className="flex h-12 items-center justify-center gap-2 rounded-xl bg-emerald-50 dark:bg-emerald-500/15 font-semibold text-emerald-700 dark:text-emerald-300">
            <CheckCircle2 size={18} /> Application submitted
          </div>
          <Link href="/account" className="block text-center text-sm font-medium text-indigo-600 dark:text-indigo-300 hover:underline">
            Track your application →
          </Link>
        </div>
      );
    }
    if (!job.is_active) {
      return (
        <div className="flex h-12 items-center justify-center rounded-xl bg-red-50 dark:bg-red-500/10 font-semibold text-red-600 dark:text-red-400">
          This position is closed
        </div>
      );
    }
    return (
      <button
        onClick={() => applyJob(job.job_id)}
        disabled={btnLoading}
        className="hh-shine flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 font-semibold text-white shadow-lg shadow-indigo-500/25 transition hover:-translate-y-0.5 hover:shadow-xl disabled:opacity-60"
      >
        <Briefcase size={18} /> {btnLoading ? "Applying…" : "Easy Apply"}
      </button>
    );
  })();

  return (
    <PageBackdrop>
      <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <button
          onClick={() => router.back()}
          className="mb-5 inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-muted-foreground transition hover:bg-white/70 dark:hover:bg-slate-900/60 hover:text-foreground"
        >
          <ArrowLeft size={16} /> Back to jobs
        </button>

        {/* ================= header ================= */}
        <div className="relative overflow-hidden rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-slate-900/70 shadow-[0_10px_40px_-18px_rgba(30,27,75,0.25)] backdrop-blur">
          <div className="h-24 bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 sm:h-28">
            <div
              className="h-full w-full opacity-30"
              style={{
                backgroundImage: "radial-gradient(rgb(255 255 255 / 0.5) 1px, transparent 1px)",
                backgroundSize: "18px 18px",
              }}
            />
          </div>
          <div className="px-5 pb-6 sm:px-8">
            <div className="-mt-10 flex flex-wrap items-end justify-between gap-4">
              <Link
                href={`/company/${job.company_id}`}
                className="h-20 w-20 overflow-hidden rounded-2xl border-4 border-white dark:border-slate-900 bg-white shadow-lg"
                aria-label={job.company_name}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={job.company_logo} alt="" className="h-full w-full object-cover" />
              </Link>
              <span
                className={cn(
                  "inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-bold",
                  job.is_active
                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                    : "bg-red-50 text-red-600 dark:bg-red-500/15 dark:text-red-300"
                )}
              >
                <span className={cn("h-1.5 w-1.5 rounded-full", job.is_active ? "bg-emerald-500" : "bg-red-500")} />
                {job.is_active ? "Actively hiring" : "Closed"}
              </span>
            </div>
            <h1 className="mt-4 text-2xl font-extrabold tracking-tight sm:text-4xl">{job.title}</h1>
            <Link
              href={`/company/${job.company_id}`}
              className="mt-1 inline-flex items-center gap-1.5 text-muted-foreground hover:text-foreground"
            >
              <Building2 size={16} /> {job.company_name}
            </Link>
            <div className="mt-4 flex flex-wrap gap-2">
              {job.location && <Chip icon={MapPin}>{job.location}</Chip>}
              {job.job_type && <Chip icon={Briefcase}>{job.job_type}</Chip>}
              {job.work_location && <Chip icon={Laptop}>{job.work_location}</Chip>}
              {job.role && <Chip icon={Sparkles}>{job.role}</Chip>}
              {job.created_at && <Chip icon={Clock}>Posted {timeAgo(job.created_at)}</Chip>}
            </div>
          </div>
        </div>

        {/* ================= body: description + apply panel ================= */}
        <div className="mt-6 grid items-start gap-6 lg:grid-cols-[1fr_340px]">
          <SectionCard icon={FileText} title="About the role" subtitle="Responsibilities, requirements and details">
            <div className="whitespace-pre-line text-[15px] leading-7 text-slate-700 dark:text-slate-300">
              {job.description}
            </div>
          </SectionCard>

          <aside className="lg:sticky lg:top-24 h-fit space-y-4">
            <SectionCard bodyClassName="p-5">
              <p className="text-xs uppercase tracking-wide text-muted-foreground">Salary</p>
              <p className="mt-1 text-3xl font-extrabold bg-gradient-to-r from-blue-600 to-violet-600 bg-clip-text text-transparent">
                {formatSalary(job.salary)}
              </p>
              <p className="text-xs text-muted-foreground">per annum</p>

              <div className="mt-4 divide-y divide-slate-100 dark:divide-white/5">
                <Fact icon={Users} label="Openings" value={`${Number(job.openings)} position${Number(job.openings) === 1 ? "" : "s"}`} />
                <Fact icon={MapPin} label="Location" value={job.location || "Not specified"} />
                <Fact icon={Laptop} label="Work mode" value={job.work_location} />
                <Fact icon={CalendarDays} label="Posted" value={new Date(job.created_at).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })} />
              </div>

              <div className="mt-5">{applyArea}</div>

              {!isOwner && (
                <p className="mt-4 flex items-start gap-2 text-xs text-muted-foreground">
                  <ShieldCheck size={14} className="mt-0.5 shrink-0 text-emerald-500" />
                  Your resume is matched with AI. Shortlisted candidates receive an online assessment by email.
                </p>
              )}
            </SectionCard>

            <Link
              href={`/company/${job.company_id}`}
              className="flex items-center gap-3 rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-slate-900/70 p-4 transition hover:border-indigo-400"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={job.company_logo} alt="" className="h-11 w-11 rounded-xl object-cover border border-slate-200 dark:border-white/10" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{job.company_name}</p>
                <p className="text-xs text-muted-foreground">View company & all open roles</p>
              </div>
              <span className="text-indigo-600 dark:text-indigo-300">→</span>
            </Link>
          </aside>
        </div>

        {/* ================= recruiter dashboard ================= */}
        {isOwner && (
          <div className="mt-10 space-y-6">
            <div className="flex items-center gap-3">
              <IconTile icon={UserCog} />
              <div>
                <h2 className="text-2xl font-extrabold tracking-tight">Recruiter dashboard</h2>
                <p className="text-sm text-muted-foreground">Automated hiring settings and every applicant for this job</p>
              </div>
            </div>

            {/* pipeline summary, also works as filter tabs */}
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-7">
              {(["All", ...APPLICATION_STATUSES] as string[]).map((s) => {
                const count = s === "All" ? jobApplications.length : jobApplications.filter((a) => a.status === s).length;
                const st = s === "All" ? null : statusStyle(s);
                const Icon = st?.icon || Users;
                const active = filterStatus === s;
                return (
                  <button
                    key={s}
                    onClick={() => setFilterStatus(s)}
                    aria-pressed={active}
                    className={cn(
                      "rounded-2xl border p-3 text-left transition",
                      active
                        ? "border-transparent bg-gradient-to-br from-blue-600 to-violet-600 text-white shadow-lg shadow-indigo-500/25"
                        : "border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-slate-900/70 hover:border-indigo-400"
                    )}
                  >
                    <Icon size={16} className={active ? "text-white/90" : "text-indigo-500"} />
                    <p className="mt-2 text-2xl font-extrabold leading-none">{count}</p>
                    <p className={cn("mt-1 text-xs font-medium", active ? "text-white/85" : "text-muted-foreground")}>
                      {s === "All" ? "All applicants" : st?.label}
                    </p>
                  </button>
                );
              })}
            </div>

            <HiringSettings job={job} onSaved={setJob} />

            <SectionCard
              icon={Users}
              title={filterStatus === "All" ? "All applicants" : `${statusStyle(filterStatus).label} applicants`}
              subtitle={`${filteredApplications.length} shown · refreshes automatically`}
            >
              {jobApplications.length === 0 ? (
                <EmptyState
                  icon={Inbox}
                  title="No applications yet"
                  text="When candidates apply, AI screens their resumes and they appear here automatically."
                />
              ) : filteredApplications.length === 0 ? (
                <EmptyState icon={Users} title={`No applicants with status "${filterStatus}"`} />
              ) : (
                <div className="space-y-4">
                  {filteredApplications.map((e) => (
                    <ApplicantCard
                      key={e.application_id}
                      app={e}
                      shortlistThreshold={job.shortlist_threshold}
                      passMark={job.oa_pass_mark}
                      onChanged={fetchJobApplications}
                    />
                  ))}
                </div>
              )}
            </SectionCard>
          </div>
        )}
      </div>
    </PageBackdrop>
  );
};

export default JobPage;
