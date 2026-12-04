"use client";
import { auth_service, useAppData } from "@/context/AppContext";
import axios from "axios";
import { useRouter } from "next/navigation";
import { useEffect, useState, type FormEvent } from "react";
import toast from "react-hot-toast";
import Cookies from "js-cookie";
import Link from "next/link";
import { ArrowRight, Building2, FileText, Mail, Phone, Search, Upload, User } from "lucide-react";
import AuthShell, { AuthButton, AuthField } from "@/components/auth-shell";
import { GOOGLE_SETUP_KEY } from "@/components/google-button";
import Loading from "@/components/loading";
import { cn } from "@/lib/utils";

const ROLES = [
  { value: "jobseeker", label: "Find a Job", desc: "Apply & track applications", icon: Search },
  { value: "recruiter", label: "Hire Talent", desc: "Post jobs & hire people", icon: Building2 },
];

interface SetupData {
  setupToken: string;
  profile: { email: string; name: string; picture?: string };
}

const CompleteProfilePage = () => {
  const router = useRouter();
  const { isAuth, loading, setUser, setIsAuth } = useAppData();
  const [setup, setSetup] = useState<SetupData | null>(null);
  const [checked, setChecked] = useState(false);
  const [role, setRole] = useState("");
  const [name, setName] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [bio, setBio] = useState("");
  const [resume, setResume] = useState<File | null>(null);
  const [btnLoading, setBtnLoading] = useState(false);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(GOOGLE_SETUP_KEY);
      if (raw) {
        const data: SetupData = JSON.parse(raw);
        setSetup(data);
        setName(data.profile.name || "");
      }
    } catch {
      /* ignore */
    }
    setChecked(true);
  }, []);

  useEffect(() => {
    if (!loading && isAuth) router.replace("/");
  }, [loading, isAuth, router]);

  if (loading || !checked) return <Loading />;

  if (!setup) {
    return (
      <AuthShell
        title="Session expired"
        subtitle="Please continue with Google again to finish creating your account."
        image="/banner-3.webp"
        panelTitle="Join a smarter way to hire and get hired"
        panelText="Job seekers find the right roles with AI resume analysis. Recruiters post jobs and manage applicants in one place."
      >
        <Link href="/register">
          <AuthButton type="button">
            Back to sign up <ArrowRight size={18} />
          </AuthButton>
        </Link>
      </AuthShell>
    );
  }

  const submitHandler = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!role) {
      toast.error("Please choose what you want to do");
      return;
    }
    if (role === "jobseeker" && !resume) {
      toast.error("Please upload your resume (PDF)");
      return;
    }

    const formData = new FormData();
    formData.append("setupToken", setup.setupToken);
    formData.append("role", role);
    formData.append("name", name);
    formData.append("phoneNumber", phoneNumber);
    if (role === "jobseeker") {
      formData.append("bio", bio);
      if (resume) formData.append("file", resume);
    }

    setBtnLoading(true);
    try {
      const { data } = await axios.post(`${auth_service}/api/auth/google/complete`, formData);
      sessionStorage.removeItem(GOOGLE_SETUP_KEY);
      Cookies.set("token", data.token, { expires: 15, secure: false, path: "/" });
      setUser(data.registeredUser || data.userObject);
      setIsAuth(true);
      toast.success("Welcome to HireHeaven!");
      router.replace("/");
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Something went wrong. Please try again.");
    } finally {
      setBtnLoading(false);
    }
  };

  return (
    <AuthShell
      title="Almost there!"
      subtitle="Tell us a little more to finish setting up your account."
      image="/banner-3.webp"
      panelTitle="Join a smarter way to hire and get hired"
      panelText="Job seekers find the right roles with AI resume analysis. Recruiters post jobs and manage applicants in one place."
      panelCta={{ label: "Learn more", href: "/about" }}
    >
      <div className="mb-5 flex items-center gap-3 rounded-xl border bg-muted/50 p-3">
        {setup.profile.picture ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={setup.profile.picture} alt="" referrerPolicy="no-referrer" className="h-10 w-10 rounded-full" />
        ) : (
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-blue-600 text-white">
            <Mail size={18} />
          </span>
        )}
        <div className="min-w-0">
          <p className="text-xs text-muted-foreground">Signed in with Google</p>
          <p className="truncate text-sm font-semibold">{setup.profile.email}</p>
        </div>
      </div>

      <form onSubmit={submitHandler} className="space-y-5">
        <div className="space-y-1.5">
          <p className="text-sm font-medium">I want to</p>
          <div className="grid grid-cols-2 gap-3">
            {ROLES.map((r) => {
              const Icon = r.icon;
              const active = role === r.value;
              return (
                <button
                  key={r.value}
                  type="button"
                  onClick={() => setRole(r.value)}
                  aria-pressed={active}
                  className={cn(
                    "rounded-xl border-2 p-3 text-left transition-all",
                    active ? "border-blue-600 bg-blue-50 dark:bg-blue-950/40" : "border-border hover:border-blue-300"
                  )}
                >
                  <Icon size={18} className={active ? "text-blue-600" : "text-muted-foreground"} />
                  <p className="mt-2 text-sm font-semibold">{r.label}</p>
                  <p className="text-xs text-muted-foreground">{r.desc}</p>
                </button>
              );
            })}
          </div>
        </div>

        {role && (
          <div className="space-y-4 animate-in fade-in duration-300">
            <AuthField
              id="name"
              label="Full name"
              icon={User}
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
              required
            />
            <AuthField
              id="phone"
              label="Phone number"
              icon={Phone}
              type="tel"
              inputMode="numeric"
              placeholder="10-digit mobile number"
              value={phoneNumber}
              onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, ""))}
              autoComplete="tel"
              required
            />

            {role === "jobseeker" && (
              <>
                <div className="space-y-1.5">
                  <p className="text-sm font-medium">Resume (PDF)</p>
                  <label
                    htmlFor="resume"
                    className="flex items-center gap-3 h-11 px-3 rounded-lg border border-dashed border-border bg-muted/60 cursor-pointer hover:border-blue-500 transition-colors"
                  >
                    <Upload size={16} className="text-muted-foreground" />
                    <span className={cn("text-sm truncate", resume ? "text-foreground" : "text-muted-foreground")}>
                      {resume ? resume.name : "Upload your resume"}
                    </span>
                  </label>
                  <input
                    id="resume"
                    type="file"
                    accept="application/pdf"
                    className="sr-only"
                    onChange={(e) => e.target.files?.[0] && setResume(e.target.files[0])}
                  />
                </div>
                <AuthField
                  id="bio"
                  label="Short bio"
                  icon={FileText}
                  type="text"
                  placeholder="e.g. React developer with 2 years experience"
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  required
                />
              </>
            )}

            <AuthButton loading={btnLoading} loadingText="Creating account...">
              Finish sign up <ArrowRight size={18} />
            </AuthButton>
          </div>
        )}
      </form>
    </AuthShell>
  );
};

export default CompleteProfilePage;
