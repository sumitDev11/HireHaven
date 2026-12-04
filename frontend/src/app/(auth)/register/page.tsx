"use client";
import { auth_service, useAppData } from "@/context/AppContext";
import axios from "axios";
import { redirect } from "next/navigation";
import React, { FormEvent, useState } from "react";
import toast from "react-hot-toast";
import Cookies from "js-cookie";
import {
  ArrowRight,
  Building2,
  FileText,
  Lock,
  Mail,
  Phone,
  Search,
  Upload,
  User,
} from "lucide-react";
import Link from "next/link";
import Loading from "@/components/loading";
import GoogleButton, { OrDivider } from "@/components/google-button";
import AuthShell, {
  AuthButton,
  AuthField,
  PasswordField,
} from "@/components/auth-shell";
import { cn } from "@/lib/utils";

const ROLES = [
  {
    value: "jobseeker",
    label: "Find a Job",
    desc: "Apply & track applications",
    icon: Search,
  },
  {
    value: "recruiter",
    label: "Hire Talent",
    desc: "Post jobs & hire people",
    icon: Building2,
  },
];

const RegisterPage = () => {
  const [name, setName] = useState("");
  const [role, setRole] = useState("");
  const [phoneNumber, setPhoneNumber] = useState("");
  const [bio, setBio] = useState("");
  const [resume, setResume] = useState<File | null>(null);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [btnLoading, setBtnLoading] = useState(false);

  const { isAuth, setUser, loading, setIsAuth } = useAppData();

  if (loading) return <Loading />;

  if (isAuth) return redirect("/");

  const submitHandler = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    if (!role) {
      toast.error("Please choose what you want to do");
      return;
    }

    setBtnLoading(true);
    const formData = new FormData();

    formData.append("role", role);
    formData.append("name", name);
    formData.append("email", email);
    formData.append("password", password);
    formData.append("phoneNumber", phoneNumber);

    if (role === "jobseeker") {
      formData.append("bio", bio);
      if (resume) {
        formData.append("file", resume);
      }
    }
    try {
      const { data } = await axios.post(
        `${auth_service}/api/auth/register`,
        formData
      );

      toast.success(data.message);

      Cookies.set("token", data.token, {
        expires: 15,
        secure: false,
        path: "/",
      });
      setUser(data.registeredUser);
      setIsAuth(true);
    } catch (error: any) {
      toast.error(
        error.response?.data?.message || "Something went wrong. Please try again."
      );
      setIsAuth(false);
    } finally {
      setBtnLoading(false);
    }
  };

  return (
    <AuthShell
      title="Create your account"
      subtitle={
        <>
          Already have an account?{" "}
          <Link
            href="/login"
            className="font-medium text-blue-600 dark:text-blue-400 underline underline-offset-2"
          >
            Sign in
          </Link>
        </>
      }
      image="/banner-3.webp"
      panelTitle="Join a smarter way to hire and get hired"
      panelText="Job seekers find the right roles with AI resume analysis. Recruiters post jobs and manage applicants in one place."
      panelCta={{ label: "Learn more", href: "/about" }}
    >
      {process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID && (
        <>
          <GoogleButton text="signup_with" />
          <OrDivider label="or sign up with email" />
        </>
      )}
      <form onSubmit={submitHandler} className="space-y-5">
        {/* Role picker */}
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
                    active
                      ? "border-blue-600 bg-blue-50 dark:bg-blue-950/40"
                      : "border-border hover:border-blue-300"
                  )}
                >
                  <Icon
                    size={18}
                    className={active ? "text-blue-600" : "text-muted-foreground"}
                  />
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
              placeholder="Enter your full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
              required
            />
            <AuthField
              id="email"
              label="Email address"
              icon={Mail}
              type="email"
              placeholder="Enter your email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
              required
            />
            <PasswordField
              id="password"
              label="Password"
              icon={Lock}
              placeholder="Create a password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              autoComplete="new-password"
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
                    <span
                      className={cn(
                        "text-sm truncate",
                        resume ? "text-foreground" : "text-muted-foreground"
                      )}
                    >
                      {resume ? resume.name : "Upload your resume"}
                    </span>
                  </label>
                  <input
                    id="resume"
                    type="file"
                    accept="application/pdf"
                    className="sr-only"
                    onChange={(e) => {
                      if (e.target.files && e.target.files[0]) {
                        setResume(e.target.files[0]);
                      }
                    }}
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
              Create Account <ArrowRight size={18} />
            </AuthButton>
          </div>
        )}
      </form>
    </AuthShell>
  );
};

export default RegisterPage;
