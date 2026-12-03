"use client";
import { job_service } from "@/context/AppContext";
import axios from "axios";
import { useParams } from "next/navigation";
import React, { useEffect, useMemo, useState } from "react";
import toast from "react-hot-toast";
import {
  AlertTriangle,
  CalendarCheck,
  CalendarClock,
  Clock,
  Loader2,
  Video,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/utils";

interface Info {
  job_title: string;
  company_name: string;
  duration_min: number;
  state: "choose" | "booked" | "closed";
  slots?: string[];
  interview_at?: string;
  interview_link?: string;
}

const Shell = ({ children }: { children: React.ReactNode }) => (
  <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-10 bg-muted/40">
    <div className="w-full max-w-xl rounded-2xl border bg-background shadow-xl p-8">{children}</div>
  </div>
);

const dayKey = (iso: string) =>
  new Date(iso).toLocaleDateString(undefined, {
    weekday: "long",
    day: "numeric",
    month: "long",
  });

const timeOf = (iso: string) =>
  new Date(iso).toLocaleTimeString(undefined, { hour: "numeric", minute: "2-digit" });

const InterviewPage = () => {
  const { token } = useParams<{ token: string }>();
  const base = `${job_service}/api/job/interview/${token}`;

  const [info, setInfo] = useState<Info | null>(null);
  const [error, setError] = useState("");
  const [selected, setSelected] = useState<string | null>(null);
  const [booking, setBooking] = useState(false);

  const load = () =>
    axios
      .get(base)
      .then(({ data }) => setInfo(data))
      .catch((e) => setError(e.response?.data?.message || "Could not load interview details"));

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [base]);

  const grouped = useMemo(() => {
    const g: Record<string, string[]> = {};
    (info?.slots || []).forEach((s) => {
      (g[dayKey(s)] ||= []).push(s);
    });
    return g;
  }, [info?.slots]);

  const book = async () => {
    if (!selected) return;
    setBooking(true);
    try {
      await axios.post(`${base}/book`, { slot: selected });
      toast.success("Interview booked! Check your email for the details.");
      await load();
    } catch (e: any) {
      toast.error(e.response?.data?.message || "Booking failed");
      setSelected(null);
      await load(); // refresh available slots
    } finally {
      setBooking(false);
    }
  };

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
          <Loader2 className="animate-spin text-blue-600" /> Loading…
        </div>
      </Shell>
    );
  }

  if (info.state === "booked" && info.interview_at) {
    return (
      <Shell>
        <CalendarCheck className="text-green-600" size={40} />
        <h1 className="mt-4 text-2xl font-bold">Your interview is scheduled</h1>
        <p className="mt-1 text-muted-foreground">
          {info.job_title} · {info.company_name}
        </p>
        <div className="mt-6 rounded-xl border p-4 space-y-2 text-sm">
          <p className="flex items-center gap-2">
            <CalendarClock size={16} className="text-blue-600" />
            <b>{dayKey(info.interview_at)}</b> at <b>{timeOf(info.interview_at)}</b>
          </p>
          <p className="flex items-center gap-2">
            <Clock size={16} className="text-blue-600" /> {info.duration_min} minutes · Video call
          </p>
        </div>
        {info.interview_link && (
          <a
            href={info.interview_link}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 w-full h-11 rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold flex items-center justify-center gap-2"
          >
            <Video size={18} /> Join Interview
          </a>
        )}
        <p className="mt-3 text-xs text-muted-foreground break-all">{info.interview_link}</p>
        <p className="mt-4 text-sm text-muted-foreground">
          The link is also in your email. Join 5 minutes early and check your camera and
          microphone.
        </p>
      </Shell>
    );
  }

  if (info.state === "closed") {
    return (
      <Shell>
        <AlertTriangle className="text-amber-500" size={36} />
        <h1 className="mt-4 text-2xl font-bold">Interview booking closed</h1>
        <p className="mt-2 text-muted-foreground">
          Interview booking is no longer available for this application.
        </p>
      </Shell>
    );
  }

  const days = Object.keys(grouped);

  return (
    <Shell>
      <p className="text-sm font-semibold text-blue-600">Interview round</p>
      <h1 className="mt-1 text-2xl font-bold">Choose your interview slot</h1>
      <p className="text-muted-foreground">
        {info.job_title} · {info.company_name} · {info.duration_min} min video call
      </p>

      {days.length === 0 ? (
        <div className="mt-6 rounded-xl border border-dashed p-6 text-center">
          <CalendarClock className="mx-auto text-muted-foreground" />
          <p className="mt-2 font-medium">No slots available right now</p>
          <p className="mt-1 text-sm text-muted-foreground">
            The recruiter will add more times soon. Please check this link again later.
          </p>
        </div>
      ) : (
        <div className="mt-6 space-y-5 max-h-[50vh] overflow-y-auto pr-1">
          {days.map((d) => (
            <div key={d}>
              <p className="text-sm font-semibold mb-2">{d}</p>
              <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
                {grouped[d].map((s) => (
                  <button
                    key={s}
                    onClick={() => setSelected(s)}
                    aria-pressed={selected === s}
                    className={cn(
                      "h-10 rounded-lg border-2 text-sm font-medium transition-colors",
                      selected === s
                        ? "border-blue-600 bg-blue-600 text-white"
                        : "border-border hover:border-blue-400"
                    )}
                  >
                    {timeOf(s)}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      <button
        onClick={book}
        disabled={!selected || booking}
        className="mt-6 w-full h-11 rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold flex items-center justify-center gap-2 disabled:opacity-50"
      >
        {booking ? <Loader2 size={18} className="animate-spin" /> : <CalendarCheck size={18} />}
        {selected ? `Confirm ${dayKey(selected)}, ${timeOf(selected)}` : "Select a time slot"}
      </button>
    </Shell>
  );
};

export default InterviewPage;
