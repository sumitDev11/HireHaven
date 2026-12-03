import { brandLayout, callout, detailsBox, esc, stepsList } from "./emailLayout.js";

/**
 * Email sent when a recruiter manually changes an application's status.
 * Each status gets its own heading, explanation and next steps.
 */
const site = () => (process.env.Frontend_Url || "http://localhost:3000").replace(/\/$/, "");

export const applicationStatusUpdateTemplate = (o: {
  name?: string | null;
  jobTitle: string;
  company?: string | null;
  status?: string;
}) => {
  const job = `${esc(o.jobTitle)}${o.company ? ` at ${esc(o.company)}` : ""}`;
  const status = o.status || "Submitted";
  const details = (statusLabel: string) =>
    detailsBox([
      ["Position", job],
      ["Application status", statusLabel],
      [
        "Updated on",
        new Date().toLocaleDateString("en-IN", {
          day: "numeric",
          month: "long",
          year: "numeric",
          timeZone: "Asia/Kolkata",
        }),
      ],
    ]);
  const footerNote = `You received this email because you applied for ${esc(o.jobTitle)} on HireHeaven.`;

  switch (status) {
    case "Hired":
      return brandLayout({
        preheader: `Congratulations! You've been selected for ${o.jobTitle}.`,
        badge: { label: "Hired", color: "#16a34a" },
        heading: `🎉 Congratulations — you're hired!`,
        greetingName: o.name,
        body: `
<p style="margin:0 0 12px">We're delighted to tell you that you have been <b>selected</b> for the role of <b>${job}</b>. This is a big achievement — well done!</p>
${details('<span style="color:#16a34a">Hired ✅</span>')}
${stepsList("What happens next", [
  "The recruiter will contact you directly with your <b>offer letter</b>, salary details and joining date.",
  "Keep an eye on your inbox (and spam folder) and your phone for their message.",
  "Have your documents ready — ID proof, education certificates and previous employment records, if any.",
])}
${callout("We wish you a fantastic start in your new role. Thank you for choosing HireHeaven! 🚀", "#16a34a", "#f0fdf4")}`,
        cta: { label: "View my applications", url: `${site()}/account` },
        footerNote,
      });

    case "Rejected":
      return brandLayout({
        preheader: `An update on your application for ${o.jobTitle}.`,
        badge: { label: "Application update", color: "#dc2626" },
        heading: `Update on your application for ${esc(o.jobTitle)}`,
        greetingName: o.name,
        body: `
<p style="margin:0 0 12px">Thank you for your interest in <b>${job}</b> and for the time you invested in the hiring process.</p>
<p style="margin:0 0 12px">After careful consideration, the recruiter has decided <b>not to move forward</b> with your application for this role.</p>
${details('<span style="color:#dc2626">Not selected</span>')}
${stepsList("Keep going", [
  "Use our <b>AI Resume Analyzer</b> to strengthen your resume for the next opportunity.",
  "Apply to roles that closely match your skills — check the job description keywords.",
  "Keep your profile and skills updated so recruiters can discover you.",
])}
${callout("A \"no\" today is not a \"no\" forever. The right role is out there — keep applying! 💪", "#16a34a", "#f0fdf4")}`,
        cta: { label: "Browse more jobs", url: `${site()}/jobs` },
        footerNote,
      });

    case "Shortlisted":
      return brandLayout({
        preheader: `You've been shortlisted for ${o.jobTitle}.`,
        badge: { label: "Shortlisted", color: "#4f46e5" },
        heading: `⭐ You've been shortlisted`,
        greetingName: o.name,
        body: `
<p style="margin:0 0 12px">Good news! The recruiter has <b>shortlisted</b> your application for <b>${job}</b>.</p>
${details('<span style="color:#4f46e5">Shortlisted</span>')}
${stepsList("What happens next", [
  "Watch your inbox — the next round details (assessment or interview) will be sent to you by email.",
  "You can also track your progress any time under <b>My Account → Your Applied Jobs</b>.",
])}`,
        cta: { label: "Track my application", url: `${site()}/account` },
        footerNote,
      });

    case "OA Passed":
    case "Interview Scheduled":
      return brandLayout({
        preheader: `You've moved to the interview round for ${o.jobTitle}.`,
        badge: { label: status, color: "#7c3aed" },
        heading: `📅 You've moved to the interview round`,
        greetingName: o.name,
        body: `
<p style="margin:0 0 12px">Your application for <b>${job}</b> has moved forward to the <b>interview stage</b>.</p>
${details(`<span style="color:#7c3aed">${esc(status)}</span>`)}
${stepsList("What happens next", [
  "Your interview date, time and video link are shown under <b>My Account → Your Applied Jobs</b>.",
  "Join 5 minutes early with your camera and microphone ready.",
])}`,
        cta: { label: "View interview details", url: `${site()}/account` },
        footerNote,
      });

    default:
      return brandLayout({
        preheader: `Your application status for ${o.jobTitle} was updated.`,
        badge: { label: "Application update", color: "#2563eb" },
        heading: `Your application status was updated`,
        greetingName: o.name,
        body: `
<p style="margin:0 0 12px">There's an update on your application for <b>${job}</b>.</p>
${details(esc(status))}
<p style="margin:0">You can track every step of your application under <b>My Account → Your Applied Jobs</b>.</p>`,
        cta: { label: "Track my application", url: `${site()}/account` },
        footerNote,
      });
  }
};
