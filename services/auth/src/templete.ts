import { brandLayout, callout, detailsBox, stepsList } from "./emailLayout.js";

/** Password reset email (link valid for 15 minutes). */
export const forgotPasswordTemplate = (resetLink: string, name?: string | null) =>
  brandLayout({
    preheader: "Reset your HireHeaven password. This link expires in 15 minutes.",
    badge: { label: "Password reset", color: "#2563eb" },
    heading: "🔐 Reset your password",
    greetingName: name,
    body: `
<p style="margin:0 0 12px">We received a request to reset the password for your <b>HireHeaven</b> account. Click the button below to choose a new password.</p>
${detailsBox([
  ["Request", "Password reset"],
  ["Link valid for", "15 minutes (one-time use)"],
  [
    "Requested on",
    new Date().toLocaleString("en-IN", {
      day: "numeric",
      month: "long",
      year: "numeric",
      hour: "numeric",
      minute: "2-digit",
      timeZone: "Asia/Kolkata",
      timeZoneName: "short",
    }),
  ],
])}
${stepsList("How to reset", [
  "Click <b>Reset Password</b> below — it opens the HireHeaven website.",
  "Enter your new password twice and click <b>Reset Password</b>.",
  "Sign in with your new password.",
])}
${callout(
  "🛡️ <b>Didn't request this?</b> You can safely ignore this email — your password will not change. For your security, never share this link with anyone. HireHeaven will never ask for your password.",
  "#d97706",
  "#fffbeb"
)}`,
    cta: { label: "Reset Password", url: resetLink },
    footerNote: "You received this email because a password reset was requested for your HireHeaven account.",
  });
