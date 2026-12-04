"use client";
import { auth_service, useAppData } from "@/context/AppContext";
import axios from "axios";
import { redirect } from "next/navigation";
import React, { FormEvent, useState } from "react";
import toast from "react-hot-toast";
import Cookies from "js-cookie";
import { ArrowRight, Lock, Mail } from "lucide-react";
import Link from "next/link";
import Loading from "@/components/loading";
import GoogleButton, { OrDivider } from "@/components/google-button";
import AuthShell, {
  AuthButton,
  AuthField,
  PasswordField,
} from "@/components/auth-shell";

const LoginPage = () => {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(true);
  const [btnLoading, setBtnLoading] = useState(false);

  const { isAuth, setUser, loading, setIsAuth, fetchApplications } =
    useAppData();

  if (loading) return <Loading />;

  if (isAuth) return redirect("/");

  const submitHandler = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();

    setBtnLoading(true);
    try {
      const { data } = await axios.post(`${auth_service}/api/auth/login`, {
        email,
        password,
      });

      toast.success(data.message);

      // "Remember me" keeps the session for 15 days; otherwise it ends
      // when the browser is closed.
      Cookies.set("token", data.token, {
        ...(remember ? { expires: 15 } : {}),
        secure: false,
        path: "/",
      });
      setUser(data.userObject);
      setIsAuth(true);
      fetchApplications();
    } catch (error: any) {
      console.log(error);
      toast.error(error.response?.data?.message || "Login failed. Try again.");
      setIsAuth(false);
    } finally {
      setBtnLoading(false);
    }
  };

  return (
    <AuthShell
      title="Sign in"
      subtitle={
        <>
          New to HireHeaven?{" "}
          <Link
            href="/register"
            className="font-medium text-blue-600 dark:text-blue-400 underline underline-offset-2"
          >
            Create an account
          </Link>
        </>
      }
      image="/about.jpg"
      panelTitle="Your next career move starts here"
      panelText="Find jobs that match your skills, track every application, and get hired faster with AI-powered tools."
      panelCta={{ label: "Browse jobs", href: "/jobs" }}
    >
      {process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID && (
        <>
          <GoogleButton text="signin_with" />
          <OrDivider label="or sign in with email" />
        </>
      )}
      <form onSubmit={submitHandler} className="space-y-5">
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
          placeholder="Enter your password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="current-password"
          required
        />

        <div className="flex items-center justify-between">
          <label className="flex items-center gap-2 text-sm cursor-pointer select-none">
            <input
              type="checkbox"
              checked={remember}
              onChange={(e) => setRemember(e.target.checked)}
              className="h-4 w-4 rounded accent-blue-600"
            />
            Remember me
          </label>
          <Link
            href="/forgot"
            className="text-sm font-medium text-blue-600 dark:text-blue-400 hover:underline"
          >
            Forgot password?
          </Link>
        </div>

        <AuthButton loading={btnLoading} loadingText="Signing in...">
          Sign In <ArrowRight size={18} />
        </AuthButton>
      </form>
    </AuthShell>
  );
};

export default LoginPage;
