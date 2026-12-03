import axios from "axios";
import crypto from "node:crypto";
import { sql } from "../utils/db.js";
import { publishToTopic } from "../producer.js";
import { generateJSON } from "./ai.js";
import { runTests, TestCase, TestResult, Language } from "./runner.js";
import {
  interviewScheduledEmail,
  oaFailedEmail,
  oaPassedEmail,
  oaPassedInterviewEmail,
  oaTerminatedEmail,
  resumeRejectedEmail,
  shortlistedEmail,
} from "./emails.js";

/* ------------------------------------------------------------------ */
/* Types                                                               */
/* ------------------------------------------------------------------ */
export interface MCQ {
  question: string;
  options: string[];
  answer: number; // index of correct option (server-side only)
}

export interface DSAProblem {
  title: string;
  statement: string;
  input_format: string;
  output_format: string;
  constraints: string;
  samples: TestCase[];
  tests: TestCase[]; // hidden (server-side only)
  reference_solution?: string; // python (server-side only)
}

export interface Assessment {
  technical: MCQ[];
  aptitude: MCQ[];
  reasoning: MCQ[];
  dsa: DSAProblem[];
}

export const MCQ_SECTIONS = ["technical", "aptitude", "reasoning"] as const;
export type MCQSection = (typeof MCQ_SECTIONS)[number];

const MCQ_POINTS = 4; // 15 MCQs  -> 60 points
const DSA_POINTS = 20; // 2 problems -> 40 points
export const OA_LINK_VALID_DAYS = 7;
export const MAX_PROCTOR_WARNINGS = 3;
export const SUBMIT_GRACE_MS = 2 * 60 * 1000;

const frontendUrl = () =>
  (process.env.Frontend_Url || "http://localhost:3000").replace(/\/$/, "");

const token = () => crypto.randomBytes(24).toString("hex");

/** Short date for email subjects, e.g. "Fri, 4 Dec, 10:00 am" (IST) */
export const fmtShort = (iso: string) =>
  new Date(iso).toLocaleString("en-IN", {
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
    timeZone: "Asia/Kolkata",
  });

export const sendMail = (to: string, subject: string, html: string) =>
  publishToTopic("send-mail", { to, subject, html }).catch((e) =>
    console.error("[hiring] failed to send mail", e)
  );

/* ------------------------------------------------------------------ */
/* 1. Resume screening                                                 */
/* ------------------------------------------------------------------ */
interface ScreeningResult {
  score: number;
  summary: string;
  matched_skills: string[];
  missing_skills: string[];
}

const screenResume = async (
  job: { title: string; role: string; description: string },
  resumeUrl: string
): Promise<ScreeningResult> => {
  const { data } = await axios.get(resumeUrl, {
    responseType: "arraybuffer",
    timeout: 30000,
  });
  const pdfBase64 = Buffer.from(data).toString("base64");

  const prompt = `You are an expert technical recruiter screening a resume for a job.

JOB TITLE: ${job.title}
ROLE: ${job.role}
JOB DESCRIPTION:
${job.description}

Compare the attached resume against this job. Score how well the candidate matches the
job requirements (skills, experience, education, projects) from 0 to 100:
- 80-100: strong match, meets almost all requirements
- 60-79: good match, meets most core requirements
- 40-59: partial match, missing several core requirements
- 0-39: poor match / unrelated profile
Be fair and consistent. Judge only job-relevant qualifications.

Return ONLY JSON:
{"score": <integer 0-100>, "summary": "<2 sentence justification>",
 "matched_skills": ["..."], "missing_skills": ["..."]}`;

  const result = await generateJSON<ScreeningResult>([
    { text: prompt },
    { inlineData: { mimeType: "application/pdf", data: pdfBase64 } },
  ]);

  const score = Math.max(0, Math.min(100, Math.round(Number(result.score) || 0)));
  return {
    score,
    summary: String(result.summary || ""),
    matched_skills: Array.isArray(result.matched_skills) ? result.matched_skills.slice(0, 15) : [],
    missing_skills: Array.isArray(result.missing_skills) ? result.missing_skills.slice(0, 15) : [],
  };
};

/**
 * Scores a newly submitted application and moves it forward automatically:
 *  score >= threshold -> Shortlisted + OA link email
 *  score <  threshold -> Rejected + email
 */
export const processApplication = async (applicationId: number) => {
  const [app] = await sql`
    SELECT a.application_id, a.status, a.resume, a.applicant_email, a.job_id,
           j.title, j.role, j.description, j.shortlist_threshold, j.oa_duration_min, j.auto_hiring,
           c.name AS company_name, u.name AS candidate_name
    FROM applications a JOIN jobs j ON a.job_id = j.job_id
    JOIN companies c ON j.company_id = c.company_id
    LEFT JOIN users u ON u.user_id = a.applicant_id
    WHERE a.application_id = ${applicationId}`;

  if (!app) throw new Error("Application not found");
  const who = { name: app.candidate_name, jobTitle: app.title, company: app.company_name };
  if (app.status !== "Submitted") return { skipped: true, reason: "already processed" };

  const result = await screenResume(app as any, app.resume);
  console.log(
    `[hiring] application ${applicationId} resume score ${result.score} (threshold ${app.shortlist_threshold})`
  );

  await sql`UPDATE applications SET resume_score = ${result.score}, resume_feedback = ${JSON.stringify(
    result
  )} WHERE application_id = ${applicationId}`;

  // Recruiter turned automation off for this job: only score, don't decide.
  if (!app.auto_hiring) return { score: result.score, decided: false };

  if (result.score >= app.shortlist_threshold) {
    const oaToken = token();
    const [updated] = await sql`
      UPDATE applications SET status = 'Shortlisted', oa_token = ${oaToken}, oa_sent_at = NOW()
      WHERE application_id = ${applicationId} AND status = 'Submitted' RETURNING application_id`;
    if (!updated) return { skipped: true, reason: "status changed meanwhile" };

    sendMail(
      app.applicant_email,
      `🎉 You're shortlisted for ${app.title} — Online Assessment inside`,
      shortlistedEmail({
        ...who,
        resumeScore: result.score,
        link: `${frontendUrl()}/assessment/${oaToken}`,
        durationMin: app.oa_duration_min,
        validDays: OA_LINK_VALID_DAYS,
      })
    );
    // Warm up the question paper so the candidate doesn't wait on Start.
    getOrCreateAssessment(app.job_id).catch((e) =>
      console.error("[hiring] assessment pre-generation failed:", e.message)
    );
    return { score: result.score, decided: true, status: "Shortlisted" };
  }

  const [updated] = await sql`
    UPDATE applications SET status = 'Rejected'
    WHERE application_id = ${applicationId} AND status = 'Submitted' RETURNING application_id`;
  if (updated) {
    sendMail(
      app.applicant_email,
      `Update on your application for ${app.title}`,
      resumeRejectedEmail(who)
    );
  }
  return { score: result.score, decided: true, status: "Rejected" };
};

/* ------------------------------------------------------------------ */
/* 2. Assessment generation                                            */
/* ------------------------------------------------------------------ */
const validMCQ = (m: any): m is MCQ =>
  m &&
  typeof m.question === "string" &&
  Array.isArray(m.options) &&
  m.options.length === 4 &&
  m.options.every((o: any) => typeof o === "string") &&
  Number.isInteger(m.answer) &&
  m.answer >= 0 &&
  m.answer < 4;

const validTests = (t: any) =>
  Array.isArray(t) &&
  t.length > 0 &&
  t.every((c: any) => typeof c?.input === "string" && typeof c?.output === "string");

const generateAssessment = async (job: {
  title: string;
  role: string;
  description: string;
}): Promise<Assessment> => {
  const prompt = `You are creating an Online Assessment (OA) for candidates applying to this job.

JOB TITLE: ${job.title}
ROLE: ${job.role}
JOB DESCRIPTION:
${job.description}

Create:
1. "technical": exactly 5 MCQs testing the technical skills/tools mentioned in the job description.
2. "aptitude": exactly 5 quantitative aptitude MCQs (percentages, ratios, time & work, speed, probability, etc.).
3. "reasoning": exactly 5 logical reasoning MCQs (series, coding-decoding, blood relations, syllogisms, puzzles, etc.).
4. "dsa": exactly 2 DSA coding problems (one easy, one medium) relevant to a ${job.role} role.

MCQ rules: each has exactly 4 options, exactly one correct; "answer" is the 0-based index of the correct option.
Double-check every MCQ answer is correct. Vary the position of the correct answer.

DSA rules:
- Programs read from STDIN and write to STDOUT (competitive-programming style). Describe exact input/output formats.
- Include 2 "samples" and 6 hidden "tests" (with edge cases), each {"input": "...", "output": "..."} using \\n for new lines.
- Keep inputs small (under 2000 characters per test).
- Include "reference_solution": a correct, efficient Python 3 solution that reads stdin and prints the answer.

Return ONLY JSON in exactly this shape:
{
 "technical": [{"question": "...", "options": ["a","b","c","d"], "answer": 0}],
 "aptitude":  [...same shape...],
 "reasoning": [...same shape...],
 "dsa": [{"title": "...", "statement": "...", "input_format": "...", "output_format": "...",
          "constraints": "...", "samples": [{"input": "...", "output": "..."}],
          "tests": [{"input": "...", "output": "..."}], "reference_solution": "..."}]
}`;

  const raw = await generateJSON<any>([{ text: prompt }]);

  const assessment: Assessment = {
    technical: (raw.technical || []).filter(validMCQ).slice(0, 5),
    aptitude: (raw.aptitude || []).filter(validMCQ).slice(0, 5),
    reasoning: (raw.reasoning || []).filter(validMCQ).slice(0, 5),
    dsa: (raw.dsa || [])
      .filter((p: any) => p && typeof p.title === "string" && validTests(p.samples) && validTests(p.tests))
      .slice(0, 2)
      .map((p: any) => ({
        title: p.title,
        statement: String(p.statement || ""),
        input_format: String(p.input_format || ""),
        output_format: String(p.output_format || ""),
        constraints: String(p.constraints || ""),
        samples: p.samples,
        tests: p.tests,
        reference_solution: typeof p.reference_solution === "string" ? p.reference_solution : undefined,
      })),
  };

  if (
    assessment.technical.length < 3 ||
    assessment.aptitude.length < 3 ||
    assessment.reasoning.length < 3 ||
    assessment.dsa.length < 2
  ) {
    throw new Error("AI generated an incomplete assessment");
  }

  // Use the reference solution to compute expected outputs, so hidden test
  // answers come from real code instead of the AI's guesses. If the runner
  // isn't available we keep the AI-provided outputs.
  for (const p of assessment.dsa) {
    if (!p.reference_solution) continue;
    const all = [...p.samples, ...p.tests];
    const results = await runTests("python", p.reference_solution, all);
    if (results.some((r) => r.status === "runner_error")) {
      console.warn(`[hiring] runner unavailable; using AI outputs for "${p.title}"`);
      continue;
    }
    if (results.every((r) => r.status === "passed" || r.status === "wrong_answer")) {
      const outs = results.map((r) => r.stdout.trimEnd());
      p.samples = p.samples.map((t, i) => ({ input: t.input, output: outs[i] }));
      p.tests = p.tests.map((t, i) => ({ input: t.input, output: outs[p.samples.length + i] }));
    } else {
      console.warn(`[hiring] reference solution failed for "${p.title}"; using AI outputs`);
    }
  }

  return assessment;
};

const inFlight = new Map<number, Promise<Assessment>>();

/** One question paper per job, generated once and cached in the DB. */
export const getOrCreateAssessment = async (jobId: number): Promise<Assessment> => {
  const [row] = await sql`SELECT questions FROM assessments WHERE job_id = ${jobId}`;
  if (row) return row.questions as Assessment;

  if (!inFlight.has(jobId)) {
    const p = (async () => {
      const [job] = await sql`SELECT title, role, description FROM jobs WHERE job_id = ${jobId}`;
      if (!job) throw new Error("Job not found");
      const assessment = await generateAssessment(job as any);
      await sql`INSERT INTO assessments (job_id, questions) VALUES (${jobId}, ${JSON.stringify(
        assessment
      )}) ON CONFLICT (job_id) DO NOTHING`;
      const [saved] = await sql`SELECT questions FROM assessments WHERE job_id = ${jobId}`;
      return saved.questions as Assessment;
    })().finally(() => inFlight.delete(jobId));
    inFlight.set(jobId, p);
  }
  return inFlight.get(jobId)!;
};

/** Strip answers, hidden tests and reference solutions before sending to the browser. */
export const toPublicAssessment = (a: Assessment) => ({
  technical: a.technical.map(({ question, options }) => ({ question, options })),
  aptitude: a.aptitude.map(({ question, options }) => ({ question, options })),
  reasoning: a.reasoning.map(({ question, options }) => ({ question, options })),
  dsa: a.dsa.map(({ title, statement, input_format, output_format, constraints, samples }) => ({
    title,
    statement,
    input_format,
    output_format,
    constraints,
    samples,
  })),
});

/* ------------------------------------------------------------------ */
/* 3. Grading                                                          */
/* ------------------------------------------------------------------ */
export interface Submission {
  mcq: Partial<Record<MCQSection, (number | null)[]>>;
  dsa: { language: Language; code: string }[];
}

export const gradeAssessment = async (a: Assessment, sub: Submission) => {
  const sections: Record<string, { correct: number; total: number }> = {};
  let points = 0;
  let max = 0;

  for (const s of MCQ_SECTIONS) {
    const answers = sub.mcq?.[s] || [];
    const correct = a[s].filter((q, i) => answers[i] === q.answer).length;
    sections[s] = { correct, total: a[s].length };
    points += correct * MCQ_POINTS;
    max += a[s].length * MCQ_POINTS;
  }

  const dsa: { title: string; passed: number; total: number; language: string; status: string }[] = [];
  for (let i = 0; i < a.dsa.length; i++) {
    const p = a.dsa[i];
    const s = sub.dsa?.[i];
    const tests = [...p.samples, ...p.tests];
    let results: TestResult[] = [];
    if (s?.code?.trim()) {
      results = await runTests(s.language, s.code, tests);
    }
    const passed = results.filter((r) => r.status === "passed").length;
    const firstFail = results.find((r) => r.status !== "passed");
    const runnerDown = results.some((r) => r.status === "runner_error");
    dsa.push({
      title: p.title,
      passed,
      total: tests.length,
      language: s?.language || "-",
      status: !s?.code?.trim() ? "not_attempted" : firstFail ? firstFail.status : "passed",
    });
    if (runnerDown) {
      // Our infrastructure failed, not the candidate: leave this problem out of
      // the score (status "runner_error" is shown to the recruiter) instead of
      // giving 0 points.
      console.error(`[hiring] code runner unavailable while grading "${p.title}"`);
      continue;
    }
    points += (passed / tests.length) * DSA_POINTS;
    max += DSA_POINTS;
  }

  const score = max ? Math.round((points / max) * 100) : 0;
  return { score, sections, dsa };
};

/* ------------------------------------------------------------------ */
/* 4. Automatic interview scheduling                                   */
/* ------------------------------------------------------------------ */
const IST_OFFSET_MIN = 330; // India Standard Time = UTC+5:30 (no DST)
const MIN_NOTICE_MS = 18 * 60 * 60 * 1000; // book at least ~next day
const DEFAULT_WINDOWS: [number, number][] = [
  [10 * 60, 13 * 60], // 10:00 - 13:00 IST
  [14 * 60, 17 * 60], // 14:00 - 17:00 IST
];

/** Default availability when the recruiter hasn't added slots:
 *  Mon-Fri, 10 AM-1 PM and 2-5 PM IST, for the next 14 days. */
const defaultSlots = (durationMin: number): string[] => {
  const out: string[] = [];
  const nowIst = new Date(Date.now() + IST_OFFSET_MIN * 60000);
  for (let d = 1; d <= 14; d++) {
    const day = new Date(
      Date.UTC(nowIst.getUTCFullYear(), nowIst.getUTCMonth(), nowIst.getUTCDate() + d)
    );
    const dow = day.getUTCDay();
    if (dow === 0 || dow === 6) continue; // skip weekends
    for (const [startMin, endMin] of DEFAULT_WINDOWS) {
      for (let m = startMin; m + durationMin <= endMin; m += durationMin) {
        // IST wall-clock time -> UTC instant
        out.push(new Date(day.getTime() + (m - IST_OFFSET_MIN) * 60000).toISOString());
      }
    }
  }
  return out;
};

/**
 * Books the earliest free slot for an application that passed the OA and
 * emails the candidate + recruiter. Uses the recruiter's slots if any are
 * upcoming, otherwise default working hours. Returns null if nothing is free.
 */
export const autoScheduleInterview = async (applicationId: number, oaScore?: number) => {
  const [app] = await sql`
    SELECT a.application_id, a.job_id, a.applicant_email, a.status, a.interview_at,
           a.oa_score, a.resume_score, a.interview_token,
           j.title, j.interview_slots, j.interview_duration_min, j.posted_by_recuriter_id,
           c.name AS company_name, u.name AS candidate_name,
           r.name AS recruiter_name, r.email AS recruiter_email
    FROM applications a JOIN jobs j ON a.job_id = j.job_id
    JOIN companies c ON j.company_id = c.company_id
    LEFT JOIN users u ON u.user_id = a.applicant_id
    LEFT JOIN users r ON r.user_id = j.posted_by_recuriter_id
    WHERE a.application_id = ${applicationId}`;
  if (!app || app.status !== "OA Passed" || app.interview_at) return null;

  const minStart = Date.now() + MIN_NOTICE_MS;
  const recruiterSlots = ((app.interview_slots || []) as string[]).filter(
    (s) => new Date(s).getTime() > minStart
  );
  const candidates = (
    recruiterSlots.length ? recruiterSlots : defaultSlots(app.interview_duration_min)
  )
    .filter((s) => new Date(s).getTime() > minStart)
    .sort();

  const taken = await sql`
    SELECT interview_at FROM applications WHERE job_id = ${app.job_id} AND interview_at IS NOT NULL`;
  const takenSet = new Set(taken.map((t: any) => new Date(t.interview_at).toISOString()));

  const link = `https://meet.jit.si/HireHeaven-${app.job_id}-${crypto.randomBytes(6).toString("hex")}`;

  for (const slot of candidates) {
    const iso = new Date(slot).toISOString();
    if (takenSet.has(iso)) continue;
    try {
      const [booked] = await sql`
        UPDATE applications SET interview_at = ${iso}, interview_link = ${link},
          status = 'Interview Scheduled'
        WHERE application_id = ${applicationId} AND interview_at IS NULL AND status = 'OA Passed'
        RETURNING interview_at`;
      if (!booked) return null; // booked meanwhile by another request

      const score = oaScore ?? app.oa_score ?? 0;
      const mail = {
        jobTitle: app.title,
        company: app.company_name,
        whenIso: iso,
        durationMin: app.interview_duration_min,
        link,
      };
      sendMail(
        app.applicant_email,
        `✅ You cleared the OA — interview on ${fmtShort(iso)} (${app.title})`,
        oaPassedInterviewEmail({
          ...mail,
          name: app.candidate_name,
          score,
          manageUrl: app.interview_token ? `${frontendUrl()}/interview/${app.interview_token}` : undefined,
        })
      );
      if (app.recruiter_email) {
        sendMail(
          app.recruiter_email,
          `📅 Interview scheduled: ${app.candidate_name || app.applicant_email} — ${app.title}`,
          interviewScheduledEmail({
            ...mail,
            forRecruiter: {
              recruiterName: app.recruiter_name,
              candidateName: app.candidate_name,
              candidateEmail: app.applicant_email,
              oaScore: score,
              resumeScore: app.resume_score,
              jobUrl: `${frontendUrl()}/jobs/${app.job_id}`,
            },
          })
        );
      }
      console.log(`[hiring] application ${applicationId} interview auto-scheduled at ${iso}`);
      return { interview_at: iso, interview_link: link };
    } catch (e: any) {
      if (e.code === "23505") continue; // slot taken concurrently, try the next one
      throw e;
    }
  }
  console.warn(`[hiring] no free interview slot for application ${applicationId}`);
  return null;
};

/** After grading: move to interview round or reject, and email the candidate. */
export const finishAssessment = async (
  applicationId: number,
  score: number,
  result: any,
  opts: { terminated?: boolean } = {}
) => {
  const [app] = await sql`
    SELECT a.applicant_email, a.job_id, j.title, j.oa_pass_mark,
           c.name AS company_name, u.name AS candidate_name
    FROM applications a JOIN jobs j ON a.job_id = j.job_id
    JOIN companies c ON j.company_id = c.company_id
    LEFT JOIN users u ON u.user_id = a.applicant_id
    WHERE a.application_id = ${applicationId}`;
  const who = { name: app.candidate_name, jobTitle: app.title, company: app.company_name };

  // Terminated for repeated proctoring violations -> disqualified.
  if (opts.terminated) {
    await sql`UPDATE applications SET oa_score = ${score}, oa_result = ${JSON.stringify(
      result
    )}, status = 'Rejected' WHERE application_id = ${applicationId}`;
    sendMail(
      app.applicant_email,
      `Your Online Assessment was terminated — ${app.title}`,
      oaTerminatedEmail({ ...who, warnings: MAX_PROCTOR_WARNINGS })
    );
    return { passed: false, passMark: app.oa_pass_mark };
  }

  const passed = score >= app.oa_pass_mark;
  if (passed) {
    const interviewToken = token();
    await sql`UPDATE applications SET oa_score = ${score}, oa_result = ${JSON.stringify(
      result
    )}, status = 'OA Passed', interview_token = ${interviewToken}
      WHERE application_id = ${applicationId}`;

    // Book the interview automatically and send ONE email with date/time + link.
    let scheduled = null;
    try {
      scheduled = await autoScheduleInterview(applicationId, score);
    } catch (e: any) {
      console.error("[hiring] auto-scheduling failed:", e.message);
    }
    // Fallback (all slots taken / error): let the candidate pick a slot.
    if (!scheduled) {
      sendMail(
        app.applicant_email,
        `✅ You cleared the Online Assessment — ${app.title}`,
        oaPassedEmail({ ...who, score, link: `${frontendUrl()}/interview/${interviewToken}` })
      );
    }
  } else {
    await sql`UPDATE applications SET oa_score = ${score}, oa_result = ${JSON.stringify(
      result
    )}, status = 'Rejected' WHERE application_id = ${applicationId}`;
    sendMail(
      app.applicant_email,
      `Your Online Assessment result — ${app.title}`,
      oaFailedEmail({ ...who, score, passMark: app.oa_pass_mark })
    );
  }
  return { passed, passMark: app.oa_pass_mark };
};
