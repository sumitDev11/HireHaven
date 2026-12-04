"use client";
/**
 * "Continue with Google" using Google Identity Services.
 * Google gives us a signed ID token; the auth service verifies it.
 * Renders nothing if NEXT_PUBLIC_GOOGLE_CLIENT_ID is not set.
 */
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import axios from "axios";
import Cookies from "js-cookie";
import toast from "react-hot-toast";
import { auth_service, useAppData } from "@/context/AppContext";

const CLIENT_ID = process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID;
const SCRIPT_SRC = "https://accounts.google.com/gsi/client";
export const GOOGLE_SETUP_KEY = "hh_google_setup";

declare global {
  interface Window {
    google?: any;
  }
}

let scriptPromise: Promise<void> | null = null;
const loadScript = () => {
  if (window.google?.accounts?.id) return Promise.resolve();
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = SCRIPT_SRC;
      s.async = true;
      s.onload = () => resolve();
      s.onerror = () => {
        scriptPromise = null;
        reject(new Error("Could not load Google sign-in"));
      };
      document.head.appendChild(s);
    });
  }
  return scriptPromise;
};

export const OrDivider = ({ label = "or" }: { label?: string }) => (
  <div className="my-5 flex items-center gap-3 text-xs uppercase tracking-wide text-muted-foreground">
    <span className="h-px flex-1 bg-border" />
    {label}
    <span className="h-px flex-1 bg-border" />
  </div>
);

const GoogleButton = ({ text = "continue_with" }: { text?: "signin_with" | "signup_with" | "continue_with" }) => {
  const ref = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const { setUser, setIsAuth, fetchApplications } = useAppData();
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!CLIENT_ID) return;
    let cancelled = false;

    const onCredential = async ({ credential }: { credential: string }) => {
      setBusy(true);
      try {
        const { data } = await axios.post(`${auth_service}/api/auth/google`, { credential });
        if (data.needsSetup) {
          sessionStorage.setItem(
            GOOGLE_SETUP_KEY,
            JSON.stringify({ setupToken: data.setupToken, profile: data.profile })
          );
          router.push("/complete-profile");
          return;
        }
        Cookies.set("token", data.token, { expires: 15, secure: false, path: "/" });
        setUser(data.userObject);
        setIsAuth(true);
        fetchApplications();
        toast.success("Signed in with Google");
      } catch (error: any) {
        toast.error(
          error.response?.data?.message ||
            (error.response
              ? "Google sign-in failed. Please try again."
              : "Can't reach the login server. Please try again in a moment.")
        );
      } finally {
        setBusy(false);
      }
    };

    loadScript()
      .then(() => {
        if (cancelled || !ref.current) return;
        window.google.accounts.id.initialize({
          client_id: CLIENT_ID,
          callback: onCredential,
          ux_mode: "popup",
        });
        const dark = document.documentElement.classList.contains("dark");
        window.google.accounts.id.renderButton(ref.current, {
          type: "standard",
          theme: dark ? "filled_black" : "outline",
          size: "large",
          shape: "pill",
          text,
          logo_alignment: "center",
          width: Math.min(ref.current.offsetWidth || 360, 400),
        });
      })
      .catch((e) => toast.error(e.message));

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text]);

  if (!CLIENT_ID) return null;

  return (
    <div className="relative">
      <div ref={ref} className="flex min-h-[44px] w-full justify-center" />
      {busy && (
        <div className="absolute inset-0 flex items-center justify-center rounded-full bg-background/80 text-sm font-medium">
          <span className="mr-2 h-4 w-4 animate-spin rounded-full border-2 border-blue-600/30 border-t-blue-600" />
          Signing in…
        </div>
      )}
    </div>
  );
};

export default GoogleButton;
