"use client";
import { auth_service, useAppData } from "@/context/AppContext";
import axios from "axios";
import Link from "next/link";
import { redirect, useParams, useRouter } from "next/navigation";
import React, { FormEvent, useState } from "react";
import toast from "react-hot-toast";
import { ArrowLeft, KeyRound, Lock } from "lucide-react";
import AuthShell, { AuthButton, PasswordField } from "@/components/auth-shell";

const ResetPage = () => {
  const { token } = useParams();
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [btnLoading, setbtnLoading] = useState(false);
  const { isAuth } = useAppData();

  if (isAuth) return redirect("/");

  const mismatch = confirm.length > 0 && password !== confirm;

  const submitHandler = async (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (password !== confirm) {
      toast.error("Passwords do not match");
      return;
    }
    setbtnLoading(true);
    try {
      const { data } = await axios.post(
        `${auth_service}/api/auth/reset/${token}`,
        { password }
      );

      toast.success(data.message);
      setPassword("");
      setConfirm("");
      router.push("/login");
    } catch (error: any) {
      toast.error(
        error.response?.data?.message || "Reset link is invalid or expired."
      );
    } finally {
      setbtnLoading(false);
    }
  };

  return (
    <AuthShell
      title="Set a new password"
      subtitle="Choose a strong password you haven't used before."
      image="/about.jpg"
      panelTitle="Almost there"
      panelText="Create a new password and you'll be back to applying for jobs in no time."
    >
      <form onSubmit={submitHandler} className="space-y-5">
        <PasswordField
          id="password"
          label="New password"
          icon={Lock}
          placeholder="Enter new password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          autoComplete="new-password"
          required
        />
        <div className="space-y-1.5">
          <PasswordField
            id="confirm"
            label="Confirm password"
            icon={KeyRound}
            placeholder="Re-enter new password"
            value={confirm}
            onChange={(e) => setConfirm(e.target.value)}
            autoComplete="new-password"
            aria-invalid={mismatch}
            required
          />
          {mismatch && (
            <p className="text-xs text-red-600">Passwords do not match</p>
          )}
        </div>

        <AuthButton loading={btnLoading} loadingText="Updating...">
          Reset Password
        </AuthButton>
      </form>

      <Link
        href="/login"
        className="mt-6 inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft size={16} /> Back to sign in
      </Link>
    </AuthShell>
  );
};

export default ResetPage;
