/**
 * Shared HireHeaven email layout (table-based + inline styles so it renders
 * the same in Gmail, Outlook, Apple Mail and mobile apps).
 */

export const esc = (s: unknown) =>
  String(s ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

const site = () => (process.env.Frontend_Url || "http://localhost:3000").replace(/\/$/, "");
const logoUrl = () => process.env.EMAIL_LOGO_URL || "";

export const firstName = (name?: string | null) =>
  name ? esc(String(name).trim().split(/\s+/)[0]) : "there";

export const fmtDate = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
    timeZoneName: "short",
  });

/** A light box with label/value rows, e.g. job title, date, duration */
export const detailsBox = (rows: [string, string][]) => `
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:20px 0;background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px">
${rows
  .map(
    ([k, v], i) => `<tr>
<td style="padding:12px 16px;${i ? "border-top:1px solid #e2e8f0;" : ""}font-size:13px;color:#64748b;width:38%;vertical-align:top">${k}</td>
<td style="padding:12px 16px;${i ? "border-top:1px solid #e2e8f0;" : ""}font-size:14px;color:#0f172a;font-weight:600">${v}</td>
</tr>`
  )
  .join("")}
</table>`;

/** Numbered "What happens next" steps */
export const stepsList = (title: string, steps: string[]) => `
<p style="margin:24px 0 10px;font-size:15px;font-weight:700;color:#0f172a">${title}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
${steps
  .map(
    (s, i) => `<tr>
<td style="width:30px;vertical-align:top;padding:0 0 12px">
  <div style="width:24px;height:24px;line-height:24px;border-radius:12px;background:#ede9fe;color:#5b21b6;font-size:12px;font-weight:700;text-align:center">${i + 1}</div>
</td>
<td style="vertical-align:top;padding:2px 0 12px;font-size:14px;line-height:1.6;color:#334155">${s}</td>
</tr>`
  )
  .join("")}
</table>`;

/** Tip / info callout */
export const callout = (html: string, color = "#4f46e5", bg = "#eef2ff") => `
<div style="margin:20px 0;padding:14px 16px;border-left:4px solid ${color};background:${bg};border-radius:8px;font-size:14px;line-height:1.6;color:#1e293b">${html}</div>`;

export interface LayoutOptions {
  preheader: string; // preview text shown in the inbox list
  badge: { label: string; color: string }; // e.g. Shortlisted
  heading: string;
  greetingName?: string | null;
  body: string; // main HTML content
  cta?: { label: string; url: string };
  secondaryLink?: { label: string; url: string };
  footerNote?: string; // why you received this email
}

export const brandLayout = (o: LayoutOptions) => {
  const logo = logoUrl();
  const url = site();
  return `<!DOCTYPE html>
<html lang="en"><head>
<meta charset="UTF-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="color-scheme" content="light only"><title>${esc(o.heading)}</title>
</head>
<body style="margin:0;padding:0;background:#f1f5f9;font-family:'Segoe UI',Roboto,Helvetica,Arial,sans-serif;color:#0f172a">
<div style="display:none;max-height:0;overflow:hidden;opacity:0">${esc(o.preheader)}&#8199;&#65279;&#847;&#8199;&#65279;&#847;</div>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f1f5f9;padding:28px 12px">
<tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:600px">

<!-- Card -->
<tr><td style="background:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 6px 24px rgba(15,23,42,.08)">
  <div style="height:5px;background:linear-gradient(90deg,#1e3a8a,#4f46e5,#8b5cf6)"></div>
  <!-- Logo -->
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
    <td align="center" style="padding:26px 24px 20px;border-bottom:1px solid #eef2f7">
      <a href="${esc(url)}" style="text-decoration:none">
      ${
        logo
          ? `<img src="${esc(logo)}" width="230" alt="HireHeaven — Jobs • Skills • Career Growth" style="display:block;width:230px;max-width:75%;height:auto;border:0">`
          : `<span style="font-size:26px;font-weight:800;color:#0f172a">Hire<span style="color:#4c1d95">Heaven</span></span>`
      }
      </a>
    </td>
  </tr></table>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td style="padding:28px 32px 28px">
    <span style="display:inline-block;padding:5px 12px;border-radius:999px;background:${o.badge.color}18;color:${o.badge.color};font-size:12px;font-weight:700;letter-spacing:.4px;text-transform:uppercase">${esc(o.badge.label)}</span>
    <h1 style="margin:16px 0 18px;font-size:24px;line-height:1.3;color:#0f172a">${o.heading}</h1>
    <p style="margin:0 0 14px;font-size:15px;line-height:1.7;color:#334155">Hi ${firstName(o.greetingName)},</p>
    <div style="font-size:15px;line-height:1.7;color:#334155">${o.body}</div>
    ${
      o.cta
        ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:28px 0 8px"><tr><td style="border-radius:999px;background:#4f46e5;background-image:linear-gradient(90deg,#2563eb,#7c3aed)">
      <a href="${esc(o.cta.url)}" style="display:inline-block;padding:14px 30px;font-size:15px;font-weight:700;color:#ffffff;text-decoration:none;border-radius:999px">${esc(o.cta.label)} &rarr;</a>
    </td></tr></table>
    <p style="margin:10px 0 0;font-size:12px;line-height:1.5;color:#94a3b8">Button not working? Copy this link into your browser:<br><a href="${esc(o.cta.url)}" style="color:#4f46e5;word-break:break-all">${esc(o.cta.url)}</a></p>`
        : ""
    }
    ${
      o.secondaryLink
        ? `<p style="margin:16px 0 0;font-size:14px"><a href="${esc(o.secondaryLink.url)}" style="color:#4f46e5;font-weight:600;text-decoration:none">${esc(o.secondaryLink.label)} &rarr;</a></p>`
        : ""
    }
    <p style="margin:28px 0 0;font-size:15px;line-height:1.7;color:#334155">Best wishes,<br><b>The HireHeaven Team</b></p>
  </td></tr></table>
</td></tr>

<!-- Footer -->
<tr><td align="center" style="padding:24px 16px 8px;font-size:12px;line-height:1.7;color:#64748b">
  <a href="${esc(url)}/jobs" style="color:#4f46e5;text-decoration:none;font-weight:600">Browse Jobs</a> &nbsp;•&nbsp;
  <a href="${esc(url)}/account" style="color:#4f46e5;text-decoration:none;font-weight:600">My Account</a> &nbsp;•&nbsp;
  <a href="${esc(url)}/resume-analyzer" style="color:#4f46e5;text-decoration:none;font-weight:600">AI Resume Analyzer</a>
  <br><br>
  ${o.footerNote ? `${o.footerNote}<br>` : ""}
  This is an automated message — please do not reply to this email.<br>
  © ${new Date().getFullYear()} HireHeaven · Jobs • Skills • Career Growth
</td></tr>

</table></td></tr></table>
</body></html>`;
};
