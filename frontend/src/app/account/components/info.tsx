import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useAppData, utils_service } from "@/context/AppContext";
import { AccontProps } from "@/type";
import {
  AlertTriangle,
  Briefcase,
  Camera,
  CheckCircle2,
  Crown,
  Edit3,
  ExternalLink,
  FileText,
  Mail,
  Phone,
  RefreshCcw,
  Trash2,
  Upload,
  UserIcon,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import React, { ChangeEvent, useRef, useState } from "react";
import { SectionCard } from "@/components/ui-kit";

const fmt = (d: string) =>
  new Date(d).toLocaleDateString("en-IN", { year: "numeric", month: "long", day: "numeric" });

const Info: React.FC<AccontProps> = ({ user, isYourAccount }) => {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const editRef = useRef<HTMLButtonElement | null>(null);
  const resumeRef = useRef<HTMLInputElement | null>(null);

  const [name, setName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [bio, setBio] = useState("");

  const { updateProfilePic, deleteProfilePic, updateResume, btnLoading, updateUser } = useAppData();
  const router = useRouter();

  const handleDeletePic = () => {
    if (confirm("Remove your profile picture?")) deleteProfilePic();
  };

  const changeHandler = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const formData = new FormData();
      formData.append("file", file);
      updateProfilePic(formData);
    }
  };

  const handleEditClick = () => {
    editRef.current?.click();
    setName(user.name);
    setPhoneNumber(user.phone_number);
    setBio(user.bio || "");
  };

  const changeResume = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.type !== "application/pdf") {
        alert("Please upload a pdf file");
        return;
      }
      const formData = new FormData();
      formData.append("file", file);
      updateResume(formData);
    }
  };

  const subActive = user.subscription && new Date(user.subscription).getTime() > Date.now();

  return (
    <div className="space-y-6">
      {/* ================= profile header ================= */}
      <div className="overflow-hidden rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-slate-900/70 shadow-[0_10px_40px_-18px_rgba(30,27,75,0.25)] backdrop-blur">
        <div className="relative h-32 bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 sm:h-40">
          <div
            className="absolute inset-0 opacity-30"
            style={{
              backgroundImage: "radial-gradient(rgb(255 255 255 / 0.55) 1px, transparent 1px)",
              backgroundSize: "18px 18px",
            }}
          />
          <div className="absolute -bottom-10 right-10 h-40 w-40 rounded-full bg-white/10 blur-2xl" />
        </div>

        <div className="px-5 pb-6 sm:px-8">
          <div className="-mt-14 flex flex-wrap items-end justify-between gap-4">
            <div className="relative">
              <div className="h-28 w-28 overflow-hidden rounded-3xl border-4 border-white dark:border-slate-900 bg-white shadow-xl sm:h-32 sm:w-32">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={user.profile_pic ? user.profile_pic : "/user.png"} alt={user.name} className="h-full w-full object-cover" />
              </div>
              {isYourAccount && (
                <>
                  <button
                    onClick={() => inputRef.current?.click()}
                    aria-label="Change profile picture"
                    className="absolute -bottom-1 -right-1 flex h-9 w-9 items-center justify-center rounded-full bg-indigo-600 text-white shadow-lg ring-4 ring-white dark:ring-slate-900 transition hover:scale-105"
                  >
                    <Camera size={16} />
                  </button>
                  {user.profile_pic && (
                    <button
                      onClick={handleDeletePic}
                      aria-label="Remove profile picture"
                      className="absolute -top-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full bg-white dark:bg-slate-800 text-red-500 shadow ring-2 ring-white dark:ring-slate-900 transition hover:scale-105"
                    >
                      <Trash2 size={13} />
                    </button>
                  )}
                  <input type="file" className="hidden" accept="image/*" ref={inputRef} onChange={changeHandler} />
                </>
              )}
            </div>

            {isYourAccount && (
              <button
                onClick={handleEditClick}
                className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 dark:border-white/10 bg-white dark:bg-slate-900 px-4 text-sm font-semibold transition hover:border-indigo-400 hover:text-indigo-600 dark:hover:text-indigo-300"
              >
                <Edit3 size={15} /> Edit profile
              </button>
            )}
          </div>

          <div className="mt-4">
            <h1 className="text-2xl font-extrabold tracking-tight sm:text-3xl">{user.name}</h1>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 dark:bg-indigo-500/15 px-3 py-1 text-xs font-semibold capitalize text-indigo-700 dark:text-indigo-300">
                <Briefcase size={13} /> {user.role === "jobseeker" ? "Job seeker" : user.role}
              </span>
              {subActive && (
                <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 dark:bg-amber-500/15 px-3 py-1 text-xs font-semibold text-amber-700 dark:text-amber-300">
                  <Crown size={13} /> Premium
                </span>
              )}
            </div>
            {user.role === "jobseeker" && user.bio && (
              <p className="mt-4 max-w-3xl leading-relaxed text-slate-700 dark:text-slate-300">{user.bio}</p>
            )}
          </div>
        </div>
      </div>

      {/* ================= info cards ================= */}
      <div className={`grid gap-6 ${user.role === "jobseeker" ? "md:grid-cols-2 lg:grid-cols-3" : ""}`}>
        <SectionCard icon={Mail} title="Contact" tone="from-sky-500 to-blue-600">
          <div className={`grid gap-3 ${user.role === "jobseeker" ? "" : "sm:grid-cols-2"}`}>
            <div className="flex items-center gap-3">
              <Mail size={16} className="shrink-0 text-muted-foreground" />
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">Email</p>
                <p className="truncate text-sm font-medium">{user.email}</p>
              </div>
            </div>
            <div className="flex items-center gap-3">
              <Phone size={16} className="shrink-0 text-muted-foreground" />
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">Phone</p>
                <p className="truncate text-sm font-medium">{user.phone_number}</p>
              </div>
            </div>
          </div>
        </SectionCard>

        {user.role === "jobseeker" && (
          <SectionCard icon={FileText} title="Resume" tone="from-emerald-500 to-teal-600">
            {user.resume ? (
              <div className="space-y-3">
                <div className="flex items-center gap-3 rounded-2xl border border-slate-200 dark:border-white/10 p-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-red-50 dark:bg-red-500/15 text-[10px] font-extrabold text-red-600">PDF</span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold">Resume document</p>
                    {/* Open in the browser's PDF viewer (Cloudinary raw links force a download) */}
                    <Link
                      href={`${utils_service}/api/utils/download?url=${encodeURIComponent(user.resume)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-indigo-600 dark:text-indigo-300 hover:underline"
                    >
                      View PDF <ExternalLink size={11} />
                    </Link>
                  </div>
                </div>
                {isYourAccount && (
                  <Button variant="outline" size="sm" onClick={() => resumeRef.current?.click()} className="w-full gap-2">
                    <Upload size={14} /> Upload new resume
                  </Button>
                )}
              </div>
            ) : (
              <div className="text-sm text-muted-foreground">
                No resume uploaded.
                {isYourAccount && (
                  <Button size="sm" onClick={() => resumeRef.current?.click()} className="mt-3 w-full gap-2">
                    <Upload size={14} /> Upload resume (PDF)
                  </Button>
                )}
              </div>
            )}
            <input type="file" ref={resumeRef} className="hidden" accept="application/pdf" onChange={changeResume} />
          </SectionCard>
        )}

        {isYourAccount && user.role === "jobseeker" && (
          <SectionCard icon={Crown} title="Subscription" tone="from-amber-400 to-orange-500">
            {!user.subscription ? (
              <div>
                <p className="font-semibold">Free plan</p>
                <p className="mt-1 text-sm text-muted-foreground">
                  Upgrade to get your applications prioritised for recruiters.
                </p>
                <button
                  onClick={() => router.push("/subscribe")}
                  className="hh-shine mt-4 inline-flex h-10 w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-amber-400 to-orange-500 text-sm font-semibold text-white shadow-md"
                >
                  <Crown size={15} /> Go Premium
                </button>
              </div>
            ) : subActive ? (
              <div>
                <p className="flex items-center gap-2 font-semibold text-emerald-600 dark:text-emerald-400">
                  <CheckCircle2 size={17} /> Premium active
                </p>
                <p className="mt-1 text-sm text-muted-foreground">Valid until {fmt(user.subscription)}</p>
              </div>
            ) : (
              <div>
                <p className="flex items-center gap-2 font-semibold text-red-600 dark:text-red-400">
                  <AlertTriangle size={17} /> Expired
                </p>
                <p className="mt-1 text-sm text-muted-foreground">Expired on {fmt(user.subscription)}</p>
                <Button variant="destructive" size="sm" className="mt-4 w-full gap-2" onClick={() => router.push("/subscribe")}>
                  <RefreshCcw size={14} /> Renew subscription
                </Button>
              </div>
            )}
          </SectionCard>
        )}
      </div>

      {/* ================= edit dialog ================= */}
      <Dialog>
        <DialogTrigger asChild>
          <Button ref={editRef} variant="outline" className="hidden">
            Edit Profile
          </Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-[500px]">
          <DialogHeader>
            <DialogTitle className="text-2xl">Edit profile</DialogTitle>
          </DialogHeader>
          <div className="space-y-5 py-2">
            <div className="space-y-2">
              <Label htmlFor="name" className="flex items-center gap-2 text-sm font-medium">
                <UserIcon size={16} /> Full name
              </Label>
              <Input id="name" placeholder="Enter your name" className="h-11" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone" className="flex items-center gap-2 text-sm font-medium">
                <Phone size={16} /> Phone
              </Label>
              <Input
                id="phone"
                type="tel"
                inputMode="numeric"
                placeholder="Enter your phone number"
                className="h-11"
                value={phoneNumber}
                onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, ""))}
              />
            </div>
            {user.role === "jobseeker" && (
              <div className="space-y-2">
                <Label htmlFor="bio" className="flex items-center gap-2 text-sm font-medium">
                  <FileText size={16} /> Bio
                </Label>
                <textarea
                  id="bio"
                  rows={3}
                  placeholder="A short summary about you"
                  className="w-full rounded-md border bg-transparent px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40"
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                />
              </div>
            )}
            <DialogFooter>
              <Button disabled={btnLoading} onClick={() => updateUser(name, phoneNumber, bio)} className="h-11 w-full">
                {btnLoading ? "Saving changes…" : "Save changes"}
              </Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Info;
