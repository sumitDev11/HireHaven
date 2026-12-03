import {
  CalendarCheck,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  LucideIcon,
  Star,
  XCircle,
} from "lucide-react";
import { ApplicationStatus } from "@/type";

export const APPLICATION_STATUSES: ApplicationStatus[] = [
  "Submitted",
  "Shortlisted",
  "OA Passed",
  "Interview Scheduled",
  "Hired",
  "Rejected",
];

export const STATUS_STYLE: Record<
  ApplicationStatus,
  { icon: LucideIcon; badge: string; label: string }
> = {
  Submitted: {
    icon: Clock,
    label: "Submitted",
    badge:
      "bg-yellow-100 text-yellow-700 border-yellow-200 dark:bg-yellow-900/30 dark:text-yellow-400 dark:border-yellow-800",
  },
  Shortlisted: {
    icon: Star,
    label: "Shortlisted · OA",
    badge:
      "bg-indigo-100 text-indigo-700 border-indigo-200 dark:bg-indigo-900/30 dark:text-indigo-300 dark:border-indigo-800",
  },
  "OA Passed": {
    icon: ClipboardCheck,
    label: "OA Passed",
    badge:
      "bg-teal-100 text-teal-700 border-teal-200 dark:bg-teal-900/30 dark:text-teal-300 dark:border-teal-800",
  },
  "Interview Scheduled": {
    icon: CalendarCheck,
    label: "Interview Scheduled",
    badge:
      "bg-violet-100 text-violet-700 border-violet-200 dark:bg-violet-900/30 dark:text-violet-300 dark:border-violet-800",
  },
  Hired: {
    icon: CheckCircle2,
    label: "Hired",
    badge:
      "bg-green-100 text-green-700 border-green-200 dark:bg-green-900/30 dark:text-green-400 dark:border-green-800",
  },
  Rejected: {
    icon: XCircle,
    label: "Rejected",
    badge:
      "bg-red-100 text-red-700 border-red-200 dark:bg-red-900/30 dark:text-red-400 dark:border-red-800",
  },
};

export const statusStyle = (s: string) =>
  STATUS_STYLE[s as ApplicationStatus] || STATUS_STYLE.Submitted;

export const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString(undefined, {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });
