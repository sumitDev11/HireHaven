"use client";
import Image from "next/image";
import Link from "next/link";
import React, { useState } from "react";
import { Eye, EyeOff, LucideIcon } from "lucide-react";
import Logo from "@/components/logo";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";

/* ------------------------------------------------------------------ */
/* Shared look for every auth input                                    */
/* ------------------------------------------------------------------ */
export const authInputClass =
  "h-11 rounded-lg bg-muted/60 border-border/70 pl-10 focus-visible:ring-blue-500/30 focus-visible:border-blue-500";

export const AuthField = ({
  id,
  label,
  icon: Icon,
  hint,
  ...props
}: React.ComponentProps<"input"> & {
  id: string;
  label: string;
  icon: LucideIcon;
  hint?: React.ReactNode;
}) => (
  <div className="space-y-1.5">
    <div className="flex items-center justify-between">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      {hint}
    </div>
    <div className="relative">
      <Icon className="icon-style h-4 w-4" />
      <Input id={id} className={authInputClass} {...props} />
    </div>
  </div>
);

export const PasswordField = ({
  id,
  label,
  hint,
  icon: Icon,
  ...props
}: React.ComponentProps<"input"> & {
  id: string;
  label: string;
  icon: LucideIcon;
  hint?: React.ReactNode;
}) => {
  const [show, setShow] = useState(false);
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between">
        <label htmlFor={id} className="text-sm font-medium">
          {label}
        </label>
        {hint}
      </div>
      <div className="relative">
        <Icon className="icon-style h-4 w-4" />
        <Input
          id={id}
          type={show ? "text" : "password"}
          className={cn(authInputClass, "pr-11")}
          {...props}
        />
        <button
          type="button"
          onClick={() => setShow((s) => !s)}
          aria-label={show ? "Hide password" : "Show password"}
          className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
        >
          {show ? <EyeOff size={16} /> : <Eye size={16} />}
        </button>
      </div>
    </div>
  );
};

export const AuthButton = ({
  loading,
  loadingText,
  children,
  className,
  ...props
}: React.ComponentProps<"button"> & {
  loading?: boolean;
  loadingText?: string;
}) => (
  <button
    disabled={loading || props.disabled}
    className={cn(
      "w-full h-11 rounded-full bg-gradient-to-r from-blue-600 to-indigo-600 text-white font-semibold shadow-md shadow-blue-600/20",
      "flex items-center justify-center gap-2 transition-all hover:shadow-lg hover:shadow-blue-600/30 hover:brightness-110",
      "disabled:opacity-60 disabled:cursor-not-allowed",
      className
    )}
    {...props}
  >
    {loading ? (
      <>
        <span className="h-4 w-4 rounded-full border-2 border-white/40 border-t-white animate-spin" />
        {loadingText || "Please wait..."}
      </>
    ) : (
      children
    )}
  </button>
);

/* ------------------------------------------------------------------ */
/* Two-panel layout: form on the left, photo + brand panel on the right */
/* ------------------------------------------------------------------ */
interface AuthShellProps {
  title: string;
  subtitle?: React.ReactNode;
  children: React.ReactNode;
  image: string;
  panelTitle: string;
  panelText: string;
  panelCta?: { label: string; href: string };
}

const AuthShell = ({
  title,
  subtitle,
  children,
  image,
  panelTitle,
  panelText,
  panelCta,
}: AuthShellProps) => {
  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-8 md:py-12 bg-muted/40">
      <div className="w-full max-w-6xl grid md:grid-cols-[minmax(340px,430px)_1fr] rounded-2xl overflow-hidden border bg-background shadow-2xl shadow-black/10">
        {/* Left: form */}
        <div className="flex flex-col px-6 py-8 sm:px-10 sm:py-10">
          <Link href="/" aria-label="HireHeaven home" className="w-fit hover:opacity-90 transition-opacity">
            <Logo variant="full" className="h-10" />
          </Link>

          <div className="mt-8 mb-6">
            <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
            {subtitle && (
              <div className="mt-2 text-sm text-muted-foreground">
                {subtitle}
              </div>
            )}
          </div>

          <div className="flex-1">{children}</div>

          <p className="mt-10 text-center text-xs text-muted-foreground">
            © {new Date().getFullYear()} HireHeaven. All rights reserved.
          </p>
        </div>

        {/* Right: image panel */}
        <div className="relative hidden md:block min-h-[640px]">
          <Image
            src={image}
            alt=""
            fill
            priority
            sizes="(min-width: 768px) 60vw, 0px"
            className="object-cover"
          />
          {/* Brand tint + readability gradient */}
          <div className="absolute inset-0 bg-gradient-to-br from-blue-950/85 via-indigo-900/55 to-transparent" />
          <div className="absolute inset-0 bg-gradient-to-t from-black/40 via-transparent to-transparent" />

          <div className="relative z-10 p-10 lg:p-12 max-w-md text-white">
            <h2 className="text-2xl lg:text-3xl font-semibold leading-snug">
              {panelTitle}
            </h2>
            <p className="mt-3 text-white/85 leading-relaxed">{panelText}</p>
            {panelCta && (
              <Link
                href={panelCta.href}
                className="mt-5 inline-flex items-center gap-1.5 font-medium underline underline-offset-4 decoration-white/60 hover:decoration-white"
              >
                {panelCta.label} <span aria-hidden>›</span>
              </Link>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default AuthShell;
