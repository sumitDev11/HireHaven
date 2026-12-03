/** Email templates for the automated hiring pipeline. */
import {
  brandLayout,
  callout,
  detailsBox,
  esc,
  fmtDate,
  stepsList,
} from "../emailLayout.js";

interface Base {
  name?: string | null; // candidate's name
  jobTitle: string;
  company?: string | null;
}

const jobLabel = (b: Base) =>
  `${esc(b.jobTitle)}${b.company ? ` at ${esc(b.company)}` : ""}`;

/* 1. Resume shortlisted -> Online Assessment link */
export const shortlistedEmail = (
  o: Base & { resumeScore: number; link: string; durationMin: number; validDays: number }
) =>
  brandLayout({
    preheader: `Great news — you're shortlisted for ${o.jobTitle}. Your Online Assessment is ready.`,
    badge: { label: "Resume shortlisted", color: "#4f46e5" },
    heading: `🎉 You're shortlisted for ${esc(o.jobTitle)}`,
    greetingName: o.name,
    body: `
<p style="margin:0 0 12px">Thank you for applying for <b>${jobLabel(o)}</b>. We reviewed your resume against the job requirements and we're happy to tell you that your profile is a <b>strong match</b>.</p>
<p style="margin:0">You have been shortlisted for the next round: the <b>Online Assessment (OA)</b>.</p>
${detailsBox([
  ["Position", jobLabel(o)],
  ["Resume match score", `${o.resumeScore}/100`],
  ["Next round", "Online Assessment"],
  ["Time limit", `${o.durationMin} minutes`],
  ["Link valid for", `${o.validDays} days (one attempt)`],
])}
<p style="margin:0 0 8px;font-size:15px;font-weight:700;color:#0f172a">What's in the assessment</p>
<ul style="margin:0 0 4px;padding-left:20px;color:#334155">
  <li><b>Technical MCQs</b> — based on the skills in the job description</li>
  <li><b>Aptitude MCQs</b> — percentages, ratios, time &amp; work, probability</li>
  <li><b>Logical Reasoning MCQs</b> — series, puzzles, coding-decoding</li>
  <li><b>2 DSA coding problems</b> — solve in Python, JavaScript, C++ or Java</li>
</ul>
${stepsList("What happens next", [
  "Click <b>Start Online Assessment</b> below when you are ready. The timer starts only when you click <b>Start</b>.",
  "Answer the questions. Your answers are saved as you go, and everything is submitted automatically when the time runs out.",
  "You'll receive your result by email right after you submit. If you clear it, your interview is scheduled automatically.",
])}
${callout(
  "💡 <b>Tips:</b> use a laptop or desktop with a stable internet connection, keep a pen and paper for aptitude questions, and test your code with the <b>Run sample tests</b> button before submitting."
)}`,
    cta: { label: "Start Online Assessment", url: o.link },
    footerNote: `You received this email because you applied for ${esc(o.jobTitle)} on HireHeaven.`,
  });

/* 2. Resume not shortlisted */
export const resumeRejectedEmail = (o: Base) =>
  brandLayout({
    preheader: `An update on your application for ${o.jobTitle}.`,
    badge: { label: "Application update", color: "#dc2626" },
    heading: `Update on your application for ${esc(o.jobTitle)}`,
    greetingName: o.name,
    body: `
<p style="margin:0 0 12px">Thank you for your interest in <b>${jobLabel(o)}</b> and for the time you spent applying.</p>
<p style="margin:0 0 12px">After carefully reviewing your resume against the requirements of this role, we have decided <b>not to move forward</b> with your application at this time. This decision is specific to this position and the skills it needs right now.</p>
${stepsList("How to improve your chances next time", [
  "Run your resume through our free <b>AI Resume Analyzer</b> to get an ATS score and specific suggestions.",
  "Tailor your resume to each job — mention the tools, skills and keywords from the job description.",
  "Keep your HireHeaven profile and skills up to date so recruiters can find you.",
])}
${callout("New roles are posted every day. Don't give up — the right opportunity could be just one application away! 💪", "#16a34a", "#f0fdf4")}`,
    cta: { label: "Browse more jobs", url: `${(process.env.Frontend_Url || "").replace(/\/$/, "")}/jobs` },
    footerNote: `You received this email because you applied for ${esc(o.jobTitle)} on HireHeaven.`,
  });

/* 3a. OA passed — interview booked automatically */
export const oaPassedInterviewEmail = (
  o: Base & { score: number; whenIso: string; durationMin: number; link: string; manageUrl?: string }
) =>
  brandLayout({
    preheader: `You cleared the OA with ${o.score}/100. Your interview is on ${fmtDate(o.whenIso)}.`,
    badge: { label: "Interview scheduled", color: "#16a34a" },
    heading: `✅ You cleared the Online Assessment — your interview is scheduled`,
    greetingName: o.name,
    body: `
<p style="margin:0 0 12px">Congratulations! You scored <b>${o.score}/100</b> in the Online Assessment for <b>${jobLabel(o)}</b> and have been selected for the <b>Interview round</b>.</p>
<p style="margin:0">We've booked your interview for the following time:</p>
${detailsBox([
  ["Position", jobLabel(o)],
  ["OA score", `${o.score}/100`],
  ["Date &amp; time", fmtDate(o.whenIso)],
  ["Duration", `${o.durationMin} minutes`],
  ["Format", "Video call on Jitsi Meet (opens in your browser — no app needed)"],
])}
${stepsList("How to prepare", [
  "Join <b>5 minutes early</b> using the <b>Join Interview</b> button below. Allow camera and microphone access when your browser asks.",
  "Sit in a quiet, well-lit place with a stable internet connection. Headphones help.",
  "Be ready to discuss your resume, your projects and the solutions you wrote in the assessment.",
  "Keep a copy of your resume and a pen &amp; paper nearby.",
])}
${callout("If the time doesn't work for you, the recruiter may reschedule — you'll get a new email with the updated time. Keep this email; the meeting link stays the same.")}`,
    cta: { label: "Join Interview", url: o.link },
    secondaryLink: o.manageUrl ? { label: "View interview details", url: o.manageUrl } : undefined,
    footerNote: `You received this email because you took the Online Assessment for ${esc(o.jobTitle)} on HireHeaven.`,
  });

/* 3b. OA passed — fallback when no slot could be booked: candidate picks */
export const oaPassedEmail = (o: Base & { score: number; link: string }) =>
  brandLayout({
    preheader: `You cleared the OA with ${o.score}/100. Choose your interview time.`,
    badge: { label: "OA cleared", color: "#16a34a" },
    heading: `✅ You cleared the Online Assessment`,
    greetingName: o.name,
    body: `
<p style="margin:0 0 12px">Congratulations! You scored <b>${o.score}/100</b> in the Online Assessment for <b>${jobLabel(o)}</b> and have been selected for the <b>Interview round</b>.</p>
${detailsBox([
  ["Position", jobLabel(o)],
  ["OA score", `${o.score}/100`],
  ["Next round", "Video interview"],
])}
${stepsList("What happens next", [
  "Click <b>Choose Interview Slot</b> below and pick a time that suits you.",
  "You'll immediately receive another email with the confirmed time and your video call link.",
])}`,
    cta: { label: "Choose Interview Slot", url: o.link },
    footerNote: `You received this email because you took the Online Assessment for ${esc(o.jobTitle)} on HireHeaven.`,
  });

/* 4. OA not cleared */
export const oaFailedEmail = (o: Base & { score: number; passMark: number }) =>
  brandLayout({
    preheader: `Your Online Assessment result for ${o.jobTitle}.`,
    badge: { label: "Assessment result", color: "#dc2626" },
    heading: `Your Online Assessment result`,
    greetingName: o.name,
    body: `
<p style="margin:0 0 12px">Thank you for taking the Online Assessment for <b>${jobLabel(o)}</b>. We appreciate the time and effort you put in.</p>
${detailsBox([
  ["Position", jobLabel(o)],
  ["Your score", `${o.score}/100`],
  ["Score needed", `${o.passMark}/100`],
  ["Result", "Not cleared"],
])}
<p style="margin:0 0 12px">Unfortunately your score is below what's required for this role, so we won't be moving forward with your application this time.</p>
${stepsList("Keep growing", [
  "Practise DSA problems daily (arrays, strings, hashing, sorting, recursion) — consistency beats cramming.",
  "Brush up on quantitative aptitude and logical reasoning with timed practice sets.",
  "Revise the core technologies listed in job descriptions you're interested in.",
])}
${callout("Every assessment makes you better prepared for the next one. Keep applying — we're rooting for you! 🚀", "#16a34a", "#f0fdf4")}`,
    cta: { label: "Explore other jobs", url: `${(process.env.Frontend_Url || "").replace(/\/$/, "")}/jobs` },
    footerNote: `You received this email because you took the Online Assessment for ${esc(o.jobTitle)} on HireHeaven.`,
  });

/* 4b. OA terminated by proctoring (too many violations) */
export const oaTerminatedEmail = (o: Base & { warnings: number }) =>
  brandLayout({
    preheader: `Your Online Assessment for ${o.jobTitle} was ended due to repeated rule violations.`,
    badge: { label: "Assessment terminated", color: "#dc2626" },
    heading: `Your Online Assessment was terminated`,
    greetingName: o.name,
    body: `
<p style="margin:0 0 12px">Your Online Assessment for <b>${jobLabel(o)}</b> was <b>ended automatically</b> because the proctoring system detected repeated rule violations after <b>${o.warnings} warnings</b>.</p>
${detailsBox([
  ["Position", jobLabel(o)],
  ["Warnings given", `${o.warnings} of ${o.warnings}`],
  ["Result", "Disqualified — not moving forward"],
])}
<p style="margin:0 0 8px;font-size:15px;font-weight:700;color:#0f172a">Rules that are monitored during the assessment</p>
<ul style="margin:0 0 4px;padding-left:20px;color:#334155">
  <li>Your face must stay clearly visible in the camera for the whole test</li>
  <li>Only one person may be visible — no one else in the room</li>
  <li>No switching tabs or windows, and the test must stay in full-screen mode</li>
  <li>The camera must stay on</li>
</ul>
${callout(
  "If you believe this was a technical problem (for example a camera fault or poor lighting), please contact the recruiter. Your proctoring log has been shared with them for review.",
  "#d97706",
  "#fffbeb"
)}`,
    cta: { label: "Explore other jobs", url: `${(process.env.Frontend_Url || "").replace(/\/$/, "")}/jobs` },
    footerNote: `You received this email because you took the Online Assessment for ${esc(o.jobTitle)} on HireHeaven.`,
  });

/* 5. Recruiter notification: interview booked */
export const interviewScheduledEmail = (o: {
  jobTitle: string;
  company?: string | null;
  whenIso: string;
  durationMin: number;
  link: string;
  forRecruiter: {
    recruiterName?: string | null;
    candidateName?: string | null;
    candidateEmail: string;
    oaScore: number | null;
    resumeScore: number | null;
    jobUrl?: string;
  };
}) =>
  brandLayout({
    preheader: `${o.forRecruiter.candidateName || o.forRecruiter.candidateEmail} — interview on ${fmtDate(o.whenIso)}.`,
    badge: { label: "New interview", color: "#4f46e5" },
    heading: `📅 Interview scheduled for ${esc(o.jobTitle)}`,
    greetingName: o.forRecruiter.recruiterName,
    body: `
<p style="margin:0 0 12px">A candidate has cleared the Online Assessment and their interview has been <b>scheduled automatically</b>.</p>
${detailsBox([
  ["Candidate", `${esc(o.forRecruiter.candidateName || "-")}<br><span style="font-weight:400;color:#64748b">${esc(o.forRecruiter.candidateEmail)}</span>`],
  ["Position", `${esc(o.jobTitle)}${o.company ? ` · ${esc(o.company)}` : ""}`],
  ["Resume match", `${o.forRecruiter.resumeScore ?? "-"}/100`],
  ["OA score", `${o.forRecruiter.oaScore ?? "-"}/100`],
  ["Date &amp; time", fmtDate(o.whenIso)],
  ["Duration", `${o.durationMin} minutes · Jitsi Meet video call`],
])}
${stepsList("Before the interview", [
  "Review the candidate's resume, AI screening report and OA breakdown on the job page.",
  "Need a different time? Open the job page and click <b>Reschedule</b> — the candidate is emailed automatically.",
  "Join a few minutes early. Jitsi may ask the first participant to sign in (Google/GitHub) to start the meeting.",
])}`,
    cta: { label: "Join Interview", url: o.link },
    secondaryLink: o.forRecruiter.jobUrl ? { label: "View candidate on HireHeaven", url: o.forRecruiter.jobUrl } : undefined,
    footerNote: "You received this email because you posted this job on HireHeaven.",
  });

/* 6. Recruiter changed (or set) the interview time */
export const interviewRescheduledEmail = (
  o: Base & { oldIso: string | null; newIso: string; durationMin: number; link: string; note?: string }
) =>
  brandLayout({
    preheader: `${o.oldIso ? "New interview time" : "Interview scheduled"}: ${fmtDate(o.newIso)}.`,
    badge: { label: o.oldIso ? "Interview rescheduled" : "Interview scheduled", color: "#4f46e5" },
    heading: o.oldIso ? `🔄 Your interview has been rescheduled` : `📅 Your interview is scheduled`,
    greetingName: o.name,
    body: `
<p style="margin:0 0 12px">${
      o.oldIso
        ? `The recruiter has moved your interview for <b>${jobLabel(o)}</b> to a new time. Please note the updated details below.`
        : `The recruiter has scheduled your interview for <b>${jobLabel(o)}</b>.`
    }</p>
${detailsBox([
  ["Position", jobLabel(o)],
  ...(o.oldIso
    ? ([["Previous time", `<span style="text-decoration:line-through;color:#94a3b8;font-weight:400">${fmtDate(o.oldIso)}</span>`]] as [string, string][])
    : []),
  [o.oldIso ? "New date &amp; time" : "Date &amp; time", `<span style="color:#4f46e5">${fmtDate(o.newIso)}</span>`],
  ["Duration", `${o.durationMin} minutes`],
  ["Format", `Video call on Jitsi Meet${o.oldIso ? " (same link as before)" : ""}`],
])}
${
  o.note
    ? `<p style="margin:0 0 6px;font-size:15px;font-weight:700;color:#0f172a">Message from the recruiter</p>${callout(
        esc(o.note).replace(/\n/g, "<br>")
      )}`
    : ""
}
${stepsList("Reminders", [
  "Update your calendar with the new time.",
  "Join <b>5 minutes early</b> using the button below and allow camera &amp; microphone access.",
  "Use a quiet place with a stable internet connection.",
])}`,
    cta: { label: "Join Interview", url: o.link },
    footerNote: `You received this email because you're interviewing for ${esc(o.jobTitle)} on HireHeaven.`,
  });
