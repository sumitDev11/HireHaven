"use client";
import { auth_service, useAppData } from "@/context/AppContext";
import axios from "axios";
import Link from "next/link";
import { redirect } from "next/navigation";
import React, { FormEvent, useState } from "react";
import toast from "react-hot-toast";
import { ArrowLeft, Mail, MailCheck } from "lucide-react";
import AuthShell, { AuthButton, AuthField } from "@/components/auth-shell";

const ForgotPage = () => {
  const [email, setemail] = useState("");
  const [sentTo, setSentTo] = useState("");
  const [btnLoading, setbtnLoading] = useState(false);
  const { isAuth } = useAppData();

  if (isAuth) return redirect("/");

  const submitHandler = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setbtnLoading(true);
    try {
      const { data } = await axios.post(`${auth_service}/api/auth/forgot`, {
        email,
      });

      toast.success(data.message);
      setSentTo(email);
      setemail("");
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Something went wrong.");
    } finally {
      setbtnLoading(false);
    }
  };

  return (
    <AuthShell
      title={sentTo ? "Check your inbox" : "Forgot password?"}
      subtitle={
        sentTo
          ? null
          : "Enter the email you signed up with and we'll send you a link to reset your password."
      }
      image="/about.jpg"
      panelTitle="Locked out? We've got you covered"
      panelText="Reset your password in a minute and get straight back to your job search."
    >
      {sentTo ? (
        <div className="space-y-5 animate-in fade-in duration-300">
          <div className="h-14 w-14 rounded-2xl bg-blue-50 dark:bg-blue-950/40 flex items-center justify-center">
            <MailCheck className="text-blue-600" size={26} />
          </div>
          <p className="text-sm text-muted-foreground">
            If an account exists for{" "}
            <span className="font-medium text-foreground">{sentTo}</span>, a
            password reset link is on its way. Check your spam folder if you
            don&apos;t see it.
          </p>
          <button
            type="button"
            onClick={() => setSentTo("")}
            className="text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline"
          >
            Use a different email
          </button>
        </div>
      ) : (
        <form onSubmit={submitHandler} className="space-y-5">
          <AuthField
            id="email"
            label="Email address"
            icon={Mail}
            type="email"
            placeholder="Enter your email"
            value={email}
            onChange={(e) => setemail(e.target.value)}
            autoComplete="email"
            required
          />
          <AuthButton loading={btnLoading} loadingText="Sending link...">
            Send Reset Link
          </AuthButton>
        </form>
      )}

      <Link
        href="/login"
        className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft size={16} /> Back to sign in
      </Link>
    </AuthShell>
  );
};

export default ForgotPage;
