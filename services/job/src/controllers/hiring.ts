import crypto from "node:crypto";
import { Request } from "express";
import { AuthenticatedRequest } from "../middlewares/auth.js";
import { sql } from "../utils/db.js";
import ErrorHandler from "../utils/errorHandler.js";
import { TryCatch } from "../utils/TryCatch.js";
import {
  Assessment,
  autoScheduleInterview,
  finishAssessment,
  fmtShort,
  getOrCreateAssessment,
  gradeAssessment,
  MAX_PROCTOR_WARNINGS,
  MCQ_SECTIONS,
  OA_LINK_VALID_DAYS,
  processApplication,
  sendMail,
  Submission,
  SUBMIT_GRACE_MS,
  toPublicAssessment,
} from "../hiring/pipeline.js";
import { LANGUAGES, Language, runTests } from "../hiring/runner.js";
import { interviewRescheduledEmail, interviewScheduledEmail } from "../hiring/emails.js";

const isValidToken = (t: unknown): t is string =>
  typeof t === "string" && /^[a-f0-9]{48}$/.test(t);

/* ------------------------------------------------------------------ */
/* Internal: called by the user service right after a job application  */
/* ------------------------------------------------------------------ */
export const internalProcessApplication = TryCatch(async (req: Request, res) => {
  const key = process.env.INTERNAL_MAIL_KEY;
  if (!key || req.headers["x-internal-key"] !== key) {
    throw new ErrorHandler(401, "Unauthorized");
  }
  const id = Number(req.params.id);
  // Respond immediately; screening (AI call) continues in the background.
  res.json({ message: "Screening started" });
  processApplication(id).catch((e) =>
    console.error(`[hiring] screening failed for application ${id}:`, e.message)
  );
});

/* ------------------------------------------------------------------ */
/* Recruiter                                                           */
/* ------------------------------------------------------------------ */
const loadOwnedJob = async (req: AuthenticatedRequest, jobId: string | number) => {
  const user = req.user;
  if (!user) throw new ErrorHandler(401, "Authentication required");
  if (user.role !== "recruiter") throw new ErrorHandler(403, "Only recruiters can do this");
  const [job] = await sql`SELECT * FROM jobs WHERE job_id = ${jobId}`;
  if (!job) throw new ErrorHandler(404, "Job not found");
  if (job.posted_by_recuriter_id !== user.user_id) throw new ErrorHandler(403, "Not your job");
  return job;
};

const intIn = (v: unknown, min: number, max: number, name: string) => {
  const n = Number(v);
  if (!Number.isInteger(n) || n < min || n > max) {
    throw new ErrorHandler(400, `${name} must be a whole number between ${min} and ${max}`);
  }
  return n;
};

export const updateHiringSettings = TryCatch(async (req: AuthenticatedRequest, res) => {
  const job = await loadOwnedJob(req, req.params.jobId as string);
  const b = req.body || {};

  const shortlist = b.shortlist_threshold !== undefined
    ? intIn(b.shortlist_threshold, 0, 100, "Shortlist threshold") : job.shortlist_threshold;
  const passMark = b.oa_pass_mark !== undefined
    ? intIn(b.oa_pass_mark, 0, 100, "OA pass mark") : job.oa_pass_mark;
  const duration = b.oa_duration_min !== undefined
    ? intIn(b.oa_duration_min, 15, 240, "OA duration") : job.oa_duration_min;
  const interviewDuration = b.interview_duration_min !== undefined
    ? intIn(b.interview_duration_min, 10, 180, "Interview duration") : job.interview_duration_min;
  const autoHiring = b.auto_hiring !== undefined ? Boolean(b.auto_hiring) : job.auto_hiring;

  let slots: string[] = job.interview_slots || [];
  if (b.interview_slots !== undefined) {
    if (!Array.isArray(b.interview_slots) || b.interview_slots.length > 200) {
      throw new ErrorHandler(400, "interview_slots must be a list (max 200)");
    }
    const parsed = b.interview_slots.map((s: unknown) => new Date(String(s)));
    if (parsed.some((d: Date) => isNaN(d.getTime()))) {
      throw new ErrorHandler(400, "Every interview slot must be a valid date/time");
    }
    slots = [...new Set<string>(parsed.map((d: Date) => d.toISOString()))].sort();
  }

  const [updated] = await sql`
    UPDATE jobs SET shortlist_threshold = ${shortlist}, oa_pass_mark = ${passMark},
      oa_duration_min = ${duration}, interview_duration_min = ${interviewDuration},
      auto_hiring = ${autoHiring}, interview_slots = ${JSON.stringify(slots)}
    WHERE job_id = ${job.job_id} RETURNING *`;

  res.json({ message: "Hiring settings saved", job: updated });

  // Schedule anyone who passed the OA but is still waiting for an interview.
  const waiting = await sql`
    SELECT application_id FROM applications
    WHERE job_id = ${job.job_id} AND status = 'OA Passed' AND interview_at IS NULL
    ORDER BY oa_submitted_at ASC`;
  for (const w of waiting) {
    await autoScheduleInterview(w.application_id).catch((e) =>
      console.error("[hiring] auto-schedule after settings save failed:", e.message)
    );
  }
});

/** Recruiter manually (re)runs AI screening for an application */
export const rescreenApplication = TryCatch(async (req: AuthenticatedRequest, res) => {
  const [app] = await sql`SELECT job_id, status FROM applications WHERE application_id = ${req.params.id}`;
  if (!app) throw new ErrorHandler(404, "Application not found");
  await loadOwnedJob(req, app.job_id);
  if (app.status !== "Submitted") {
    throw new ErrorHandler(400, "Only applications in 'Submitted' status can be screened");
  }
  const result = await processApplication(Number(req.params.id));
  res.json({ message: "Screening complete", result });
});

/** Recruiter reschedules (or manually schedules) a candidate's interview */
export const rescheduleInterview = TryCatch(async (req: AuthenticatedRequest, res) => {
  const [app] = await sql`
    SELECT a.application_id, a.job_id, a.applicant_email, a.status, a.interview_at, a.interview_link,
           u.name AS candidate_name, c.name AS company_name
    FROM applications a
    JOIN jobs j ON j.job_id = a.job_id
    JOIN companies c ON c.company_id = j.company_id
    LEFT JOIN users u ON u.user_id = a.applicant_id
    WHERE a.application_id = ${req.params.id}`;
  if (!app) throw new ErrorHandler(404, "Application not found");
  const job = await loadOwnedJob(req, app.job_id);

  if (!["OA Passed", "Interview Scheduled"].includes(app.status)) {
    throw new ErrorHandler(400, "Only candidates who passed the OA can be scheduled");
  }

  const when = new Date(String(req.body?.interview_at || ""));
  if (isNaN(when.getTime())) throw new ErrorHandler(400, "Please choose a valid date and time");
  if (when.getTime() < Date.now() + 15 * 60 * 1000) {
    throw new ErrorHandler(400, "The interview must be at least 15 minutes from now");
  }
  const newIso = when.toISOString();
  const oldIso = app.interview_at ? new Date(app.interview_at).toISOString() : null;
  if (newIso === oldIso) throw new ErrorHandler(400, "That is already the interview time");

  const note = typeof req.body?.note === "string" ? req.body.note.trim().slice(0, 1000) : "";
  // Keep the same meeting link so the candidate isn't confused.
  const link =
    app.interview_link ||
    `https://meet.jit.si/HireHeaven-${app.job_id}-${crypto.randomBytes(6).toString("hex")}`;

  let updated;
  try {
    [updated] = await sql`
      UPDATE applications SET interview_at = ${newIso}, interview_link = ${link},
        status = 'Interview Scheduled'
      WHERE application_id = ${app.application_id} RETURNING interview_at, interview_link, status`;
  } catch (e: any) {
    if (e.code === "23505") {
      throw new ErrorHandler(409, "Another candidate already has an interview at that time");
    }
    throw e;
  }

  sendMail(
    app.applicant_email,
    `${oldIso ? "🔄 Interview rescheduled" : "📅 Interview scheduled"}: ${fmtShort(newIso)} — ${job.title}`,
    interviewRescheduledEmail({
      name: app.candidate_name,
      company: app.company_name,
      jobTitle: job.title,
      oldIso,
      newIso,
      durationMin: job.interview_duration_min,
      link,
      note,
    })
  );

  res.json({
    message: oldIso ? "Interview rescheduled — candidate notified by email" : "Interview scheduled — candidate notified by email",
    application: updated,
  });
});

/* ------------------------------------------------------------------ */
/* Candidate: Online Assessment (token link, no login needed)          */
/* ------------------------------------------------------------------ */
const loadAttempt = async (tok: unknown) => {
  if (!isValidToken(tok)) throw new ErrorHandler(404, "Invalid assessment link");
  const [app] = await sql`
    SELECT a.application_id, a.status, a.job_id, a.oa_sent_at, a.oa_started_at, a.oa_submitted_at,
           a.oa_score, a.oa_questions, a.proctor_warnings, a.proctor_terminated, a.proctor_events,
           j.title, j.oa_duration_min, j.oa_pass_mark, c.name AS company_name
    FROM applications a JOIN jobs j ON a.job_id = j.job_id JOIN companies c ON j.company_id = c.company_id
    WHERE a.oa_token = ${tok}`;
  if (!app) throw new ErrorHandler(404, "Invalid assessment link");
  return app;
};

/* ---------------- Proctoring ---------------- */
const MAX_WARNINGS = MAX_PROCTOR_WARNINGS; // 3 warnings, the next violation ends the test

// Events that count as a warning. Others (copy/paste attempts, start photo)
// are only logged for the recruiter.
const WARNING_EVENTS: Record<string, string> = {
  tab_switch: "Switched to another tab or window",
  fullscreen_exit: "Exited full-screen mode",
  no_face: "Face not visible in the camera",
  multiple_faces: "More than one person detected in the camera",
  camera_off: "Camera was turned off or blocked",
};
const LOG_ONLY_EVENTS: Record<string, string> = {
  start_photo: "Identity photo at start",
  copy_paste: "Tried to copy, cut or paste",
  right_click: "Tried to open the right-click menu",
  devtools: "Tried to open developer tools",
};
// One action (e.g. Alt+Tab) can fire blur + visibility + fullscreen events at
// once; count at most one warning per this window.
const WARNING_COOLDOWN_MS = 5000;
const MAX_EVENTS_STORED = 100;

const proctorInfo = (app: any) => ({
  warnings: app.proctor_warnings ?? 0,
  max_warnings: MAX_WARNINGS,
  terminated: !!app.proctor_terminated,
});

/** Upload a small JPEG data-URL snapshot via the utils service (Cloudinary). */
const uploadSnapshot = async (dataUrl: unknown): Promise<string | null> => {
  if (
    typeof dataUrl !== "string" ||
    !/^data:image\/(jpeg|png|webp);base64,/.test(dataUrl) ||
    dataUrl.length > 600_000 ||
    !process.env.UPLOAD_SERVICE
  ) {
    return null;
  }
  try {
    const r = await fetch(`${process.env.UPLOAD_SERVICE}/api/utils/upload`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-internal-mail-key": process.env.INTERNAL_MAIL_KEY || "",
      },
      body: JSON.stringify({ buffer: dataUrl }),
    });
    if (!r.ok) return null;
    const data: any = await r.json();
    return typeof data.url === "string" ? data.url : null;
  } catch {
    return null;
  }
};

// Process one candidate's events strictly one after another so two events
// arriving together can't both read the same warning count.
const proctorLocks = new Map<string, Promise<unknown>>();
const withLock = async <T>(key: string, fn: () => Promise<T>): Promise<T> => {
  const prev = proctorLocks.get(key) || Promise.resolve();
  const run = prev.catch(() => {}).then(fn);
  proctorLocks.set(key, run);
  try {
    return await run;
  } finally {
    if (proctorLocks.get(key) === run) proctorLocks.delete(key);
  }
};

export const reportProctorEvent = TryCatch(async (req, res) => {
  await withLock(String(req.params.token), () => handleProctorEvent(req, res));
});

const handleProctorEvent = async (req: Request, res: any) => {
  const app = await loadAttempt(req.params.token);
  if (!app.oa_started_at || app.oa_submitted_at) {
    return res.json({ ...proctorInfo(app), ignored: true });
  }
  if (app.proctor_terminated) return res.json(proctorInfo(app));

  const type = String(req.body?.type || "");
  const label = WARNING_EVENTS[type] || LOG_ONLY_EVENTS[type];
  if (!label) throw new ErrorHandler(400, "Unknown event");

  const events: any[] = Array.isArray(app.proctor_events) ? app.proctor_events : [];
  const now = Date.now();
  const lastCounted = [...events].reverse().find((e) => e.counted);
  const isWarning =
    !!WARNING_EVENTS[type] &&
    (!lastCounted || now - new Date(lastCounted.at).getTime() > WARNING_COOLDOWN_MS);

  const warnings = (app.proctor_warnings ?? 0) + (isWarning ? 1 : 0);
  const terminated = warnings > MAX_WARNINGS;

  // Snapshots only for camera-related events and the start photo
  const wantsPhoto = ["start_photo", "no_face", "multiple_faces"].includes(type);
  const snapshot = wantsPhoto && events.length < MAX_EVENTS_STORED
    ? await uploadSnapshot(req.body?.snapshot)
    : null;

  const event = {
    type,
    label,
    at: new Date(now).toISOString(),
    counted: isWarning,
    warning_no: isWarning ? warnings : undefined,
    detail: typeof req.body?.detail === "string" ? req.body.detail.slice(0, 200) : undefined,
    snapshot: snapshot || undefined,
  };

  await sql`
    UPDATE applications
    SET proctor_warnings = ${warnings},
        proctor_terminated = ${terminated},
        proctor_events = CASE WHEN jsonb_array_length(proctor_events) < ${MAX_EVENTS_STORED}
                              THEN proctor_events || ${JSON.stringify([event])}::jsonb
                              ELSE proctor_events END
    WHERE application_id = ${app.application_id} AND oa_submitted_at IS NULL`;

  if (isWarning) {
    console.log(
      `[proctor] application ${app.application_id}: ${type} -> warning ${warnings}/${MAX_WARNINGS}${
        terminated ? " (TERMINATED)" : ""
      }`
    );
  }

  res.json({
    warnings,
    max_warnings: MAX_WARNINGS,
    terminated,
    counted: isWarning,
    label,
  });
};

const deadlineOf = (app: any) =>
  app.oa_started_at
    ? new Date(new Date(app.oa_started_at).getTime() + app.oa_duration_min * 60_000)
    : null;

export const getAssessmentInfo = TryCatch(async (req, res) => {
  const app = await loadAttempt(req.params.token);
  const base = {
    job_title: app.title,
    company_name: app.company_name,
    duration_min: app.oa_duration_min,
  };

  if (app.oa_submitted_at) {
    return res.json({
      ...base,
      state: "submitted",
      score: app.oa_score,
      passed: app.proctor_terminated
        ? false
        : app.oa_score !== null
        ? app.oa_score >= app.oa_pass_mark
        : null,
      terminated: !!app.proctor_terminated,
    });
  }
  if (app.status !== "Shortlisted") {
    return res.json({ ...base, state: "closed" });
  }
  const expired =
    !app.oa_started_at &&
    Date.now() - new Date(app.oa_sent_at).getTime() > OA_LINK_VALID_DAYS * 86_400_000;
  if (expired) return res.json({ ...base, state: "expired" });

  res.json({
    ...base,
    state: app.oa_started_at ? "in_progress" : "not_started",
    deadline: deadlineOf(app),
    proctor: proctorInfo(app),
  });
});

export const startAssessment = TryCatch(async (req, res) => {
  const app = await loadAttempt(req.params.token);
  if (app.oa_submitted_at) throw new ErrorHandler(400, "Assessment already submitted");
  if (app.status !== "Shortlisted") throw new ErrorHandler(400, "This assessment is closed");

  let questions: Assessment = app.oa_questions;
  let startedAt = app.oa_started_at;

  if (!startedAt) {
    const expired =
      Date.now() - new Date(app.oa_sent_at).getTime() > OA_LINK_VALID_DAYS * 86_400_000;
    if (expired) throw new ErrorHandler(410, "This assessment link has expired");

    // Snapshot the paper onto the attempt so later job edits can't change it.
    const paper = await getOrCreateAssessment(app.job_id);
    const [started] = await sql`
      UPDATE applications SET oa_started_at = NOW(), oa_questions = ${JSON.stringify(paper)}
      WHERE application_id = ${app.application_id} AND oa_started_at IS NULL
      RETURNING oa_started_at, oa_questions`;
    if (started) {
      startedAt = started.oa_started_at;
      questions = started.oa_questions;
    } else {
      const fresh = await loadAttempt(req.params.token); // started in another tab
      startedAt = fresh.oa_started_at;
      questions = fresh.oa_questions;
    }
  }

  res.json({
    deadline: deadlineOf({ ...app, oa_started_at: startedAt }),
    questions: toPublicAssessment(questions),
    proctor: proctorInfo(app),
  });
});

// Light rate limit for "Run code": 1 run / 3 s and 60 runs per attempt.
const runLog = new Map<string, { last: number; count: number }>();

export const runAssessmentCode = TryCatch(async (req, res) => {
  const tok = req.params.token as string;
  const app = await loadAttempt(tok);
  if (!app.oa_started_at || app.oa_submitted_at) throw new ErrorHandler(400, "Assessment not active");
  if (Date.now() > deadlineOf(app)!.getTime()) throw new ErrorHandler(400, "Time is over");

  const entry = runLog.get(tok) || { last: 0, count: 0 };
  if (Date.now() - entry.last < 3000) throw new ErrorHandler(429, "Please wait a few seconds between runs");
  if (entry.count >= 60) throw new ErrorHandler(429, "Run limit reached for this assessment");
  runLog.set(tok, { last: Date.now(), count: entry.count + 1 });

  const { problem, language, code } = req.body || {};
  const p = (app.oa_questions as Assessment).dsa[Number(problem)];
  if (!p) throw new ErrorHandler(400, "Invalid problem");
  if (!LANGUAGES.includes(language)) throw new ErrorHandler(400, "Unsupported language");

  // "Run" only checks the visible sample tests.
  const results = await runTests(language as Language, String(code || ""), p.samples);
  res.json({
    results: results.map((r, i) => ({
      input: p.samples[i].input,
      expected: p.samples[i].output,
      stdout: r.stdout.slice(0, 2000),
      stderr: r.stderr.slice(0, 2000),
      status: r.status,
    })),
  });
});

export const submitAssessment = TryCatch(async (req, res) => {
  const app = await loadAttempt(req.params.token);
  if (!app.oa_started_at) throw new ErrorHandler(400, "Assessment not started");
  if (app.oa_submitted_at) throw new ErrorHandler(400, "Assessment already submitted");

  const late = Date.now() > deadlineOf(app)!.getTime() + SUBMIT_GRACE_MS;

  // Lock the attempt first so a double click can't grade twice.
  const [locked] = await sql`
    UPDATE applications SET oa_submitted_at = NOW()
    WHERE application_id = ${app.application_id} AND oa_submitted_at IS NULL
    RETURNING application_id`;
  if (!locked) throw new ErrorHandler(400, "Assessment already submitted");

  const body = req.body || {};
  const submission: Submission = {
    mcq: {},
    dsa: Array.isArray(body.dsa)
      ? body.dsa.slice(0, 2).map((d: any) => ({
          language: LANGUAGES.includes(d?.language) ? d.language : "python",
          code: typeof d?.code === "string" ? d.code : "",
        }))
      : [],
  };
  for (const s of MCQ_SECTIONS) {
    const arr = body.mcq?.[s];
    submission.mcq[s] = Array.isArray(arr)
      ? arr.slice(0, 20).map((v: any) => (Number.isInteger(v) ? v : null))
      : [];
  }

  // Re-read: a proctoring termination may have happened just before submit.
  const [pr] = await sql`
    SELECT proctor_terminated, proctor_warnings FROM applications
    WHERE application_id = ${app.application_id}`;
  const terminated = !!pr?.proctor_terminated;
  const proctor = { warnings: pr?.proctor_warnings ?? 0, terminated };

  let graded: any;
  if (late) {
    graded = { score: 0, sections: {}, dsa: [], late: true };
  } else {
    graded = await gradeAssessment(app.oa_questions as Assessment, submission);
  }
  graded.proctor = proctor;

  const outcome = await finishAssessment(app.application_id, graded.score, graded, { terminated });
  res.json({
    message: terminated
      ? "Assessment terminated due to repeated violations"
      : late
      ? "Submitted after the time limit"
      : "Assessment submitted",
    score: graded.score,
    passed: outcome.passed,
    terminated,
    sections: graded.sections,
    dsa: graded.dsa,
  });
});

/* ------------------------------------------------------------------ */
/* Candidate: interview slot booking (token link)                      */
/* ------------------------------------------------------------------ */
const loadInterview = async (tok: unknown) => {
  if (!isValidToken(tok)) throw new ErrorHandler(404, "Invalid interview link");
  const [app] = await sql`
    SELECT a.application_id, a.status, a.job_id, a.applicant_email, a.interview_at, a.interview_link,
           a.oa_score, a.resume_score,
           j.title, j.interview_slots, j.interview_duration_min, j.posted_by_recuriter_id,
           c.name AS company_name, u.name AS candidate_name,
           r.name AS recruiter_name, r.email AS recruiter_email
    FROM applications a JOIN jobs j ON a.job_id = j.job_id JOIN companies c ON j.company_id = c.company_id
    LEFT JOIN users u ON u.user_id = a.applicant_id
    LEFT JOIN users r ON r.user_id = j.posted_by_recuriter_id
    WHERE a.interview_token = ${tok}`;
  if (!app) throw new ErrorHandler(404, "Invalid interview link");
  return app;
};

const availableSlots = async (app: any) => {
  const taken = await sql`
    SELECT interview_at FROM applications
    WHERE job_id = ${app.job_id} AND interview_at IS NOT NULL`;
  const takenSet = new Set(taken.map((t: any) => new Date(t.interview_at).toISOString()));
  const minStart = Date.now() + 60 * 60 * 1000; // at least 1 hour from now
  return ((app.interview_slots || []) as string[]).filter(
    (s) => new Date(s).getTime() > minStart && !takenSet.has(new Date(s).toISOString())
  );
};

export const getInterviewInfo = TryCatch(async (req, res) => {
  let app = await loadInterview(req.params.token);

  // Passed the OA but not booked yet (e.g. no slots were free at the time):
  // try to auto-schedule now.
  if (app.status === "OA Passed" && !app.interview_at) {
    const booked = await autoScheduleInterview(app.application_id).catch((e) => {
      console.error("[hiring] auto-schedule on view failed:", e.message);
      return null;
    });
    if (booked) app = await loadInterview(req.params.token);
  }

  const base = {
    job_title: app.title,
    company_name: app.company_name,
    duration_min: app.interview_duration_min,
  };
  if (app.interview_at) {
    return res.json({
      ...base,
      state: "booked",
      interview_at: app.interview_at,
      interview_link: app.interview_link,
    });
  }
  if (app.status !== "OA Passed") return res.json({ ...base, state: "closed" });
  res.json({ ...base, state: "choose", slots: await availableSlots(app) });
});

export const bookInterview = TryCatch(async (req, res) => {
  const app = await loadInterview(req.params.token);
  if (app.interview_at) throw new ErrorHandler(400, "Interview already booked");
  if (app.status !== "OA Passed") throw new ErrorHandler(400, "Interview booking is closed");

  const requested = new Date(String(req.body?.slot || ""));
  if (isNaN(requested.getTime())) throw new ErrorHandler(400, "Invalid slot");
  const slotIso = requested.toISOString();
  const slots = await availableSlots(app);
  if (!slots.some((s) => new Date(s).toISOString() === slotIso)) {
    throw new ErrorHandler(409, "That slot is no longer available. Please pick another.");
  }

  const room = `HireHeaven-${app.job_id}-${crypto.randomBytes(6).toString("hex")}`;
  const link = `https://meet.jit.si/${room}`;

  let booked;
  try {
    [booked] = await sql`
      UPDATE applications SET interview_at = ${slotIso}, interview_link = ${link},
        status = 'Interview Scheduled'
      WHERE application_id = ${app.application_id} AND interview_at IS NULL
      RETURNING interview_at`;
  } catch (e: any) {
    if (e.code === "23505") {
      throw new ErrorHandler(409, "Someone just booked that slot. Please pick another.");
    }
    throw e;
  }
  if (!booked) throw new ErrorHandler(400, "Interview already booked");

  const mail = {
    jobTitle: app.title,
    company: app.company_name,
    durationMin: app.interview_duration_min,
    link,
  };
  sendMail(
    app.applicant_email,
    `📅 Interview scheduled: ${fmtShort(slotIso)} — ${app.title}`,
    interviewRescheduledEmail({ ...mail, name: app.candidate_name, oldIso: null, newIso: slotIso })
  );

  if (app.recruiter_email) {
    sendMail(
      app.recruiter_email,
      `📅 Interview scheduled: ${app.candidate_name || app.applicant_email} — ${app.title}`,
      interviewScheduledEmail({
        ...mail,
        whenIso: slotIso,
        forRecruiter: {
          recruiterName: app.recruiter_name,
          candidateName: app.candidate_name,
          candidateEmail: app.applicant_email,
          oaScore: app.oa_score,
          resumeScore: app.resume_score,
          jobUrl: `${(process.env.Frontend_Url || "").replace(/\/$/, "")}/jobs/${app.job_id}`,
        },
      })
    );
  }

  res.json({ message: "Interview booked", interview_at: slotIso, interview_link: link });
});
