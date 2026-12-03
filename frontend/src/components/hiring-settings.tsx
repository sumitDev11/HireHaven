"use client";
import { job_service } from "@/context/AppContext";
import { Job } from "@/type";
import axios from "axios";
import Cookies from "js-cookie";
import { CalendarPlus, Loader2, Save, Settings2, Trash2, X } from "lucide-react";
import React, { useState } from "react";
import toast from "react-hot-toast";
import { formatDateTime } from "@/lib/application-status";
import { cn } from "@/lib/utils";

const NumberField = ({
  label,
  hint,
  value,
  onChange,
  min,
  max,
  suffix,
}: {
  label: string;
  hint: string;
  value: number;
  onChange: (n: number) => void;
  min: number;
  max: number;
  suffix: string;
}) => (
  <label className="block">
    <span className="text-sm font-semibold">{label}</span>
    <div className="mt-1.5 flex items-center rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800/60 focus-within:border-indigo-400 focus-within:ring-2 focus-within:ring-indigo-500/20">
      <input
        type="number"
        min={min}
        max={max}
        value={Number.isFinite(value) ? value : ""}
        onChange={(e) => onChange(parseInt(e.target.value, 10))}
        className="w-full bg-transparent px-3 h-10 outline-none text-sm"
      />
      <span className="px-3 text-xs text-muted-foreground">{suffix}</span>
    </div>
    <span className="mt-1 block text-xs text-muted-foreground">{hint}</span>
  </label>
);

const HiringSettings = ({ job, onSaved }: { job: Job; onSaved: (j: Job) => void }) => {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [auto, setAuto] = useState(job.auto_hiring ?? true);
  const [shortlist, setShortlist] = useState(job.shortlist_threshold ?? 60);
  const [passMark, setPassMark] = useState(job.oa_pass_mark ?? 60);
  const [oaDuration, setOaDuration] = useState(job.oa_duration_min ?? 60);
  const [ivDuration, setIvDuration] = useState(job.interview_duration_min ?? 30);
  const [slots, setSlots] = useState<string[]>(job.interview_slots ?? []);

  // slot generator
  const [date, setDate] = useState("");
  const [from, setFrom] = useState("10:00");
  const [to, setTo] = useState("13:00");

  const futureSlots = slots.filter((s) => new Date(s).getTime() > Date.now());

  const addSlots = () => {
    if (!date || !from || !to) return toast.error("Choose a date and time range");
    const start = new Date(`${date}T${from}`);
    const end = new Date(`${date}T${to}`);
    if (isNaN(start.getTime()) || end <= start) return toast.error("End time must be after start time");
    if (!ivDuration || ivDuration < 10) return toast.error("Set the interview duration first");
    const created: string[] = [];
    for (let t = start.getTime(); t + ivDuration * 60000 <= end.getTime(); t += ivDuration * 60000) {
      if (t > Date.now()) created.push(new Date(t).toISOString());
    }
    if (!created.length) return toast.error("No future slots fit in that range");
    setSlots((s) => [...new Set([...s, ...created])].sort());
    toast.success(`${created.length} slot${created.length > 1 ? "s" : ""} added — remember to save`);
  };

  const save = async () => {
    setSaving(true);
    try {
      const { data } = await axios.put(
        `${job_service}/api/job/${job.job_id}/hiring`,
        {
          auto_hiring: auto,
          shortlist_threshold: shortlist,
          oa_pass_mark: passMark,
          oa_duration_min: oaDuration,
          interview_duration_min: ivDuration,
          interview_slots: futureSlots,
        },
        { headers: { Authorization: `Bearer ${Cookies.get("token")}` } }
      );
      toast.success(data.message);
      onSaved({ ...job, ...data.job });
    } catch (e: any) {
      toast.error(e.response?.data?.message || "Could not save settings");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="overflow-hidden rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-slate-900/70 shadow-[0_10px_40px_-18px_rgba(30,27,75,0.25)] backdrop-blur">
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex w-full flex-wrap items-center justify-between gap-3 px-5 py-4 text-left sm:px-6"
        aria-expanded={open}
      >
        <div className="flex items-center gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-blue-600 to-violet-600 text-white shadow-md shadow-indigo-500/20">
            <Settings2 size={20} />
          </span>
          <div>
            <p className="text-lg font-bold leading-tight">Automated hiring</p>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              <span
                className={cn(
                  "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-semibold",
                  auto
                    ? "bg-emerald-50 text-emerald-700 dark:bg-emerald-500/15 dark:text-emerald-300"
                    : "bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-300"
                )}
              >
                <span className={cn("h-1.5 w-1.5 rounded-full", auto ? "bg-emerald-500" : "bg-slate-400")} />
                {auto ? "Automation on" : "Automation off"}
              </span>
              <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                Shortlist ≥ {shortlist}
              </span>
              <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                OA pass ≥ {passMark}
              </span>
              <span className="rounded-full bg-slate-100 dark:bg-slate-800 px-2 py-0.5 text-[11px] font-medium text-slate-600 dark:text-slate-300">
                {futureSlots.length ? `${futureSlots.length} slots` : "Default hours"}
              </span>
            </div>
          </div>
        </div>
        <span className="inline-flex h-9 items-center rounded-xl border border-slate-200 dark:border-white/10 px-3 text-sm font-semibold text-indigo-600 dark:text-indigo-300">
          {open ? "Close" : "Edit settings"}
        </span>
      </button>

      {open && (
        <div className="space-y-6 border-t border-slate-100 dark:border-white/5 p-5 sm:p-6">
          <label className="flex cursor-pointer items-start gap-4 rounded-2xl border border-slate-200 dark:border-white/10 p-4">
            <span className="relative mt-0.5 inline-flex shrink-0">
              <input
                type="checkbox"
                checked={auto}
                onChange={(e) => setAuto(e.target.checked)}
                className="peer sr-only"
              />
              <span className="h-6 w-11 rounded-full bg-slate-300 dark:bg-slate-700 transition peer-checked:bg-gradient-to-r peer-checked:from-blue-600 peer-checked:to-violet-600 peer-focus-visible:ring-2 peer-focus-visible:ring-indigo-500/50" />
              <span className="absolute left-0.5 top-0.5 h-5 w-5 rounded-full bg-white shadow transition peer-checked:translate-x-5" />
            </span>
            <span>
              <span className="font-medium text-sm">Run the pipeline automatically</span>
              <span className="block text-xs text-muted-foreground">
                AI scores every resume, shortlists or rejects it, sends the Online Assessment, grades
                it and invites passing candidates to book an interview. When off, resumes are only
                scored and you decide manually.
              </span>
            </span>
          </label>

          <div className="grid sm:grid-cols-2 gap-4">
            <NumberField
              label="Resume shortlist threshold"
              hint="AI resume match score needed to get the OA"
              value={shortlist}
              onChange={setShortlist}
              min={0}
              max={100}
              suffix="/ 100"
            />
            <NumberField
              label="OA pass mark"
              hint="OA score needed to reach the interview round"
              value={passMark}
              onChange={setPassMark}
              min={0}
              max={100}
              suffix="/ 100"
            />
            <NumberField
              label="OA duration"
              hint="Time limit for the whole assessment"
              value={oaDuration}
              onChange={setOaDuration}
              min={15}
              max={240}
              suffix="min"
            />
            <NumberField
              label="Interview duration"
              hint="Length of each interview slot"
              value={ivDuration}
              onChange={setIvDuration}
              min={10}
              max={180}
              suffix="min"
            />
          </div>

          <div>
            <p className="text-sm font-medium">Interview slots</p>
            <p className="text-xs text-muted-foreground">
              Candidates who pass the OA are automatically booked into the earliest free slot (at
              least ~1 day ahead) and get an email with the date, time and meeting link. Each slot is
              used once.
            </p>
            <div className="mt-3 flex flex-wrap items-end gap-2">
              <label className="text-xs">
                Date
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="mt-1 block h-10 rounded-lg border bg-background px-2 text-sm"
                />
              </label>
              <label className="text-xs">
                From
                <input
                  type="time"
                  value={from}
                  onChange={(e) => setFrom(e.target.value)}
                  className="mt-1 block h-10 rounded-lg border bg-background px-2 text-sm"
                />
              </label>
              <label className="text-xs">
                To
                <input
                  type="time"
                  value={to}
                  onChange={(e) => setTo(e.target.value)}
                  className="mt-1 block h-10 rounded-lg border bg-background px-2 text-sm"
                />
              </label>
              <button
                type="button"
                onClick={addSlots}
                className="h-10 px-3 rounded-lg border text-sm font-medium flex items-center gap-1.5 hover:bg-accent"
              >
                <CalendarPlus size={15} /> Add slots
              </button>
            </div>

            {futureSlots.length > 0 ? (
              <div className="mt-3 flex flex-wrap gap-2">
                {futureSlots.map((s) => (
                  <span
                    key={s}
                    className="inline-flex items-center gap-1 rounded-full bg-muted pl-3 pr-1 py-1 text-xs"
                  >
                    {formatDateTime(s)}
                    <button
                      onClick={() => setSlots((all) => all.filter((x) => x !== s))}
                      aria-label={`Remove ${formatDateTime(s)}`}
                      className="h-5 w-5 rounded-full hover:bg-background flex items-center justify-center"
                    >
                      <X size={12} />
                    </button>
                  </span>
                ))}
                <button
                  onClick={() => setSlots([])}
                  className="inline-flex items-center gap-1 text-xs text-red-600 hover:underline"
                >
                  <Trash2 size={12} /> Clear all
                </button>
              </div>
            ) : (
              <p className="mt-3 text-xs text-muted-foreground">
                No custom slots — interviews are auto-scheduled in default working hours:
                Mon–Fri, 10 AM–1 PM and 2–5 PM (IST). Add slots to use your own times instead.
              </p>
            )}
          </div>

          <div className="flex justify-end">
            <button
              onClick={save}
              disabled={saving}
              className={cn(
                "h-10 px-5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 text-white text-sm font-semibold flex items-center gap-2 shadow-md shadow-indigo-500/25",
                "disabled:opacity-60"
              )}
            >
              {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />}
              Save settings
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

export default HiringSettings;
