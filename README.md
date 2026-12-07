# HireHeaven: AI-Powered Job Portal with an Automated Hiring Pipeline

HireHeaven is a full-stack, microservices-based job portal. It combines a classic job board (companies, job posts, one-click applications, status tracking) with an **end-to-end automated hiring pipeline** and **AI career tools**:

- **AI resume screening:** every application is scored against the job description by Google Gemini, and strong matches are shortlisted automatically.
- **AI-generated Online Assessment (OA):** shortlisted candidates get a unique test built from the job description: technical, aptitude and reasoning MCQs, plus 2 coding (DSA) problems.
- **Proctored test:** camera-based face detection, tab-switch and full-screen monitoring, with 3 warnings before the test is terminated.
- **Auto-grading and auto-scheduling:** the OA is graded on the server, and candidates who pass get an interview booked automatically, with a Jitsi video link sent by email.
- **AI Resume Analyzer and AI Career Guidance** for job seekers, plus **Google sign-in** and **Razorpay** subscriptions.

Most job-portal projects stop at "post a job, click apply". HireHeaven automates the slow part in the middle: reading resumes, testing skills and booking interviews, so recruiters only spend time on candidates who have already proven themselves, and candidates hear back in days instead of weeks.

---

## Table of Contents

- [Live Demo](#live-demo)
- [Features](#features)
  - [1. Job Board](#1-job-board)
  - [2. Authentication and Google Sign-In](#2-authentication-and-google-sign-in)
  - [3. Automated Hiring Pipeline](#3-automated-hiring-pipeline)
  - [4. Proctored Online Assessment](#4-proctored-online-assessment)
  - [5. Interview Scheduling](#5-interview-scheduling)
  - [6. AI Resume Analyzer](#6-ai-resume-analyzer)
  - [7. AI Career Guidance](#7-ai-career-guidance)
  - [8. Dashboards and Application Tracking](#8-dashboards-and-application-tracking)
  - [9. Subscriptions and Payments](#9-subscriptions-and-payments)
  - [10. Branded Transactional Emails](#10-branded-transactional-emails)
- [Architecture](#architecture)
- [Tech Stack](#tech-stack)
- [Folder Structure](#folder-structure)
- [Database Schema](#database-schema)
- [API Documentation](#api-documentation)
- [Hiring Pipeline Deep Dive](#hiring-pipeline-deep-dive)
- [Code Runner Deep Dive](#code-runner-deep-dive)
- [Authentication Flow Deep Dive](#authentication-flow-deep-dive)
- [Email Delivery Deep Dive](#email-delivery-deep-dive)
- [Security](#security)
- [Running Locally](#running-locally)
- [Deploying to Production](#deploying-to-production)
- [Known Limitations](#known-limitations)
- [Roadmap](#roadmap)
- [License](#license)

---

## Live Demo

| Service | URL |
|---|---|
| Frontend | <https://hireheaven11.vercel.app> |
| Auth API | <https://hirehaven-3.onrender.com> |
| User API | <https://hirehaven-2.onrender.com> |
| Job API (+ hiring pipeline) | <https://hirehaven-1.onrender.com> |
| Payment API | <https://hirehaven-4.onrender.com> |
| Utils API (AI, uploads, mail) | <https://hirehaven.onrender.com> |

> The backend runs on Render's free tier. Services sleep after about 15 minutes without traffic, so the first request after a pause can take 30 to 60 seconds while they wake up. Every service has a `GET /` health route that an uptime monitor can ping to keep it awake.

---

## Features

### 1. Job Board

- Public job listing (`/jobs`) with **keyword search**, **location filter**, **job-type and work-mode filters** (Full-time, Part-time, Contract, Internship / On-site, Remote, Hybrid) and sorting.
- Job detail page (`/jobs/[id]`) with salary (₹ LPA), location, openings, role and a sticky apply panel.
- Recruiters create a **company profile** (with logo), then post, edit, close and delete jobs from `/company/[id]`.
- **One-click apply** for job seekers, using the resume stored on their profile.
- Recruiters view every resume **inline in the browser** (no forced download) through a safe PDF proxy.

### 2. Authentication and Google Sign-In

- Email and password registration with **role selection**: `jobseeker` or `recruiter`. Job seekers upload a resume (PDF) at sign-up.
- **Continue with Google** on the login and register pages, using Google Identity Services. The auth service verifies Google's signed ID token; no client secret is needed.
- New Google users complete a **one-time setup step** (`/complete-profile`): choose a role, add a phone number, and for job seekers a resume and short bio.
- JWT sessions (15-day expiry) stored in a cookie and sent as `Authorization: Bearer <token>`.
- **Forgot and reset password:** a 15-minute reset link is emailed and can only be used once. Tokens are stored in Redis, or in memory if Redis is not configured.

### 3. Automated Hiring Pipeline

The core of the project. When a job seeker applies, the job runs through these steps with no recruiter action needed:

1. **AI resume screening:** Gemini reads the PDF resume and the job description and returns a 0 to 100 match score, a short justification, and matched and missing skills.
2. **Shortlist or reject:** score at or above the job's threshold (default 60) means **Shortlisted** and an OA invitation email; below means **Rejected** and a polite email with improvement tips.
3. **Online Assessment:** a unique, single-use test link valid for 7 days (see below).
4. **Auto-grading:** MCQs and code are graded on the server. Candidates at or above the pass mark (default 60%) move on; the rest get a result email.
5. **Interview booked automatically:** the earliest free slot is booked and both the candidate and the recruiter receive an email with the date, time and Jitsi Meet link.
6. **Hired:** the recruiter marks the final decision, the candidate gets a congratulations email, and the status shows as **Hired** on their dashboard.

Recruiters control everything per job in **Hiring settings**: turn automation on or off, change the shortlist threshold, OA pass mark, OA duration and interview length, and add their own interview time slots. They can also **re-screen** an application or **reschedule** an interview; the candidate is emailed automatically.

### 4. Proctored Online Assessment

- Generated by Gemini from the job description, **once per job**, so every candidate for that role gets the same paper:
  - 5 **technical** MCQs based on the skills in the job description
  - 5 **quantitative aptitude** MCQs
  - 5 **logical reasoning** MCQs
  - 2 **DSA coding problems** (one easy, one medium) with sample and hidden test cases
- Scoring: 15 MCQs × 4 points = 60, plus 2 problems × 20 points = 40, for a total of **100**.
- Candidates can code in **Python, JavaScript, C++ or Java**, run their code against the sample tests, then submit.
- A Python reference solution generated with the problem is run on the test inputs, so expected outputs come from real code rather than the AI's guess.
- **Correct answers and hidden tests never reach the browser.**
- **Proctoring:**
  - The camera must stay on. Face detection (MediaPipe BlazeFace) runs **entirely in the browser**, and no video is uploaded.
  - Exactly one clear face must be visible. No face for more than 4 seconds, or a second person in view, triggers a warning.
  - Switching tabs, leaving the window, or exiting full-screen triggers a warning.
  - **3 warnings allowed; the next violation ends the test.** Warnings are counted on the server, with a 5-second cooldown so one event isn't counted twice.
  - Small camera snapshots are saved for camera-related events, so the recruiter can review them.
- The timer is enforced on the server, with a 2-minute grace period for network delays.

### 5. Interview Scheduling

- Uses the recruiter's own slots if they've added any. Otherwise it uses **default working hours**: Monday to Friday, 10 AM to 1 PM and 2 PM to 5 PM IST, over the next 14 days.
- A database unique index guarantees **two candidates can never get the same slot** for a job, even if they finish at the same moment.
- Each interview gets its own **Jitsi Meet** room link (free, opens in the browser, no app needed).
- If no slot is free, the candidate receives a link to pick a time themselves.

### 6. AI Resume Analyzer

Upload a PDF resume (`/resume-analyzer`, also on the home page) and get, in seconds:

- An overall **ATS compatibility score** (0 to 100) shown as an animated score ring
- A breakdown for **formatting, keywords, structure and readability**, each scored with feedback
- **Strengths**, and **suggestions** labelled high, medium or low priority

The PDF is sent straight to Gemini as inline data, so no separate text-extraction step is needed.

### 7. AI Career Guidance

Enter your skills (`/career-guide`, also on the home page), with one-click suggestions such as React, Python or SQL, and receive:

- A short summary of your profile
- 2 to 3 **recommended roles**, each with responsibilities and why it fits you
- A **skills-to-learn roadmap** grouped by area, explaining why and how to learn each skill
- A suggested **learning approach**

AI output is shown as **plain text**, never as raw HTML, so model output cannot inject markup into the page.

### 8. Dashboards and Application Tracking

- **Job seekers** (`/account`): profile, skills, resume (view or replace), profile picture, and an **applied-jobs tracker** with a 5-step progress bar (Applied → Shortlisted → Assessment → Interview → Hired). It shows OA and interview links when it's the candidate's turn to act.
- **Recruiters** (`/jobs/[id]`): pipeline summary tiles that double as filters, and an **applicant card** for each candidate with resume score, matched and missing skills, OA score per section, proctoring warnings with snapshots, interview time and link, and actions (view resume, re-screen, reschedule, hire or reject).

### 9. Subscriptions and Payments

- Premium subscription (`/subscribe`) for **₹119 per 30 days**, paid through **Razorpay** checkout.
- The payment signature is verified on the server before the subscription expiry date is extended.
- Subscribed applicants are flagged on their applications so recruiters can see them.

### 10. Branded Transactional Emails

All emails share one branded HTML layout with the HireHeaven logo:

| Email | When it's sent |
|---|---|
| Reset password | User requests a reset |
| Shortlisted + OA link | Resume score passes the threshold |
| Resume not shortlisted | Resume score below the threshold (with tips) |
| OA passed + interview scheduled | Candidate passes the OA and a slot is booked |
| OA passed, pick a time | Passed, but no free slot was available |
| OA not cleared | Candidate scores below the pass mark |
| OA terminated | Too many proctoring violations |
| Interview scheduled / rescheduled | Sent to both candidate and recruiter |
| Hired / Rejected / status update | Recruiter changes the application status |

---

## Architecture

HireHeaven is split into **5 independent Express services** and a **Next.js frontend**, all talking over HTTP. Each service has its own `package.json`, owns its own tables, and is deployed separately.

```mermaid
flowchart TB
    subgraph Client
        FE["Next.js 16 Frontend<br/>(React 19, Tailwind v4)<br/>Vercel"]
    end

    subgraph Services["Backend microservices (Express 5 + TypeScript) on Render"]
        AUTH["Auth :5000<br/>register, login, Google, reset"]
        USER["User :5002<br/>profile, skills, apply"]
        JOB["Job :5003<br/>companies, jobs, hiring pipeline"]
        PAY["Payment :5004<br/>Razorpay"]
        UTILS["Utils :5001<br/>AI tools, uploads, mail"]
    end

    subgraph External["Data and third-party services"]
        PG[("Neon Postgres")]
        REDIS[("Redis<br/>reset tokens")]
        CLOUD["Cloudinary<br/>resumes, photos, logos, snapshots"]
        GEMINI["Google Gemini 2.5 Flash"]
        JDOODLE["JDoodle / Judge0 / Docker<br/>code runner"]
        BREVO["Brevo<br/>email"]
        GOOGLE["Google Identity"]
        RZP["Razorpay"]
    end

    FE --> AUTH & USER & JOB & PAY & UTILS
    FE -. "Sign in with Google" .-> GOOGLE

    USER -- "new application (internal key)" --> JOB
    AUTH & USER & JOB -- "upload / delete (internal key)" --> UTILS
    AUTH & JOB -- "send mail" --> UTILS
    UTILS --> BREVO
    UTILS --> CLOUD
    UTILS --> GEMINI
    JOB --> GEMINI
    JOB --> JDOODLE
    AUTH --> GOOGLE
    AUTH --> REDIS
    PAY --> RZP
    AUTH & USER & JOB & PAY --> PG
```

### Why this split?

| Service | Owns |
|---|---|
| **auth** | Identity: registration, login, Google sign-in, password reset |
| **user** | The job seeker's side: profile, skills, resume, applying, my applications |
| **job** | The recruiter's side: companies, jobs, applicants, and the whole hiring pipeline (screening, OA, proctoring, grading, scheduling) |
| **payment** | Razorpay orders and signature verification |
| **utils** | Shared infrastructure: Cloudinary uploads, the PDF viewer proxy, AI tools, and outgoing email |

A bug in payments can't take down login, and the heavy AI and pipeline work in the job service doesn't slow down browsing.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Next.js 16 (App Router), React 19, TypeScript |
| Styling and UI | Tailwind CSS v4, shadcn/ui (Radix), lucide-react, next-themes (dark mode), custom CSS 3D effects |
| Proctoring | MediaPipe Tasks Vision (BlazeFace), self-hosted model and WASM files |
| Backend | Express 5 + TypeScript (ESM) |
| Database | PostgreSQL on [Neon](https://neon.tech), raw SQL through `@neondatabase/serverless` (no ORM) |
| Auth | JWT (`jsonwebtoken`), `bcrypt`, Google Identity Services + `google-auth-library` |
| Cache | Redis (password-reset tokens, optional) |
| AI | Google Gemini `gemini-2.5-flash` via REST |
| Code execution | JDoodle API (production), Judge0, or sandboxed Docker containers (local) |
| File storage | Cloudinary |
| Email | Brevo (SMTP relay or REST API), optional Upstash QStash queue |
| Payments | Razorpay |
| Video interviews | Jitsi Meet links |
| Hosting | Vercel (frontend) + Render (5 backend services) |

---

## Folder Structure

```
HireHaven/
├── frontend/                              # Next.js app (deployed to Vercel)
│   ├── public/
│   │   ├── mediapipe/                     # Self-hosted face-detection model + WASM
│   │   └── logo*.png, hero-image1.webp, banner-3.webp, about.jpg
│   └── src/
│       ├── app/
│       │   ├── (auth)/
│       │   │   ├── login/  register/  forgot/  reset/[token]/
│       │   │   └── complete-profile/      # One-time setup for new Google users
│       │   ├── account/                   # Role-aware dashboard + components
│       │   ├── jobs/  jobs/[id]/          # Job list, job detail, recruiter applicant view
│       │   ├── company/[id]/
│       │   ├── assessment/[token]/        # Proctored Online Assessment
│       │   ├── interview/[token]/         # Pick-a-slot page (fallback)
│       │   ├── resume-analyzer/  career-guide/  about/  subscribe/
│       │   ├── payment/success/[id]/
│       │   └── page.tsx                   # Home page
│       ├── components/
│       │   ├── proctor/                   # use-proctor hook + proctoring UI
│       │   ├── google-button.tsx  auth-shell.tsx  logo.tsx
│       │   ├── applicant-card.tsx  hiring-settings.tsx  job-card.tsx
│       │   ├── resume-analyser.tsx  carrer-guide.tsx  marketing.tsx  tilt-card.tsx
│       │   └── ui/                        # shadcn/ui primitives
│       └── context/AppContext.tsx         # Auth state + service URLs (from env)
│
└── services/                              # One folder per Render web service
    ├── auth/src/
    │   ├── controllers/auth.ts            # register, login, forgot, reset
    │   ├── controllers/google.ts          # Google sign-in + profile completion
    │   ├── utils/resetStore.ts            # Redis / in-memory reset tokens
    │   ├── emailLayout.ts  templete.ts    # Branded email layout + reset email
    │   └── producer.ts                    # Mail sender (direct or QStash)
    ├── user/src/
    │   └── controllers/user.ts            # profile, skills, uploads, apply
    ├── job/src/
    │   ├── controllers/job.ts             # companies, jobs, applications
    │   ├── controllers/hiring.ts          # OA, proctoring, interviews, settings
    │   ├── hiring/
    │   │   ├── pipeline.ts                # screening → OA → grading → scheduling
    │   │   ├── ai.ts                      # Gemini client with retries
    │   │   ├── runner.ts                  # Code runner (JDoodle / Judge0 / Docker)
    │   │   └── emails.ts                  # Pipeline email templates
    │   └── emailLayout.ts  tempelete.ts
    ├── payment/src/
    │   └── controllers/payment.ts         # Razorpay checkout + verify
    └── utils/src/
        ├── routes.ts                      # upload, delete, PDF proxy, AI endpoints
        └── mailHandler.ts                 # Brevo SMTP / API sender
```

---

## Database Schema

All services share one Neon Postgres database, and each service creates its own tables at startup with `CREATE TABLE IF NOT EXISTS` / `ADD COLUMN IF NOT EXISTS`, so there's no separate migration step.

```mermaid
erDiagram
    USERS ||--o{ USER_SKILLS : has
    SKILLS ||--o{ USER_SKILLS : tagged
    COMPANIES ||--o{ JOBS : posts
    JOBS ||--o{ APPLICATIONS : receives
    JOBS ||--o| ASSESSMENTS : has
    USERS ||--o{ APPLICATIONS : submits

    USERS {
        serial user_id PK
        varchar name
        varchar email "UNIQUE"
        varchar password "bcrypt hash"
        varchar phone_number
        enum role "jobseeker | recruiter"
        text bio
        varchar resume
        varchar profile_pic
        timestamptz subscription "expiry"
    }
    COMPANIES {
        serial company_id PK
        varchar name "UNIQUE"
        text description
        varchar website
        varchar logo
        int recruiter_id
    }
    JOBS {
        serial job_id PK
        varchar title
        text description
        numeric salary
        varchar location
        enum job_type
        enum work_location
        int company_id FK
        boolean is_active
        boolean auto_hiring "default true"
        int shortlist_threshold "default 60"
        int oa_pass_mark "default 60"
        int oa_duration_min "default 60"
        int interview_duration_min "default 30"
        jsonb interview_slots
    }
    ASSESSMENTS {
        int job_id PK
        jsonb questions "MCQs + DSA (answers stay server-side)"
    }
    APPLICATIONS {
        serial application_id PK
        int job_id FK
        int applicant_id
        enum status "Submitted | Shortlisted | OA Passed | Interview Scheduled | Hired | Rejected"
        varchar resume
        int resume_score
        jsonb resume_feedback
        varchar oa_token "UNIQUE"
        jsonb oa_questions
        int oa_score
        jsonb oa_result
        int proctor_warnings
        jsonb proctor_events
        boolean proctor_terminated
        varchar interview_token "UNIQUE"
        timestamptz interview_at "UNIQUE per job"
        text interview_link
    }
```

---

## API Documentation

Protected endpoints need `Authorization: Bearer <jwt>`. "Internal" endpoints are only called by other HireHeaven services and require the shared `INTERNAL_MAIL_KEY` header. Every service also has `GET /` as a health check.

### Auth Service: `/api/auth`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/register` | none | `multipart/form-data`: `name, email, password, phoneNumber, role, bio?, file?` (resume required for job seekers) |
| POST | `/login` | none | `{ email, password }` → `{ token, userObject }` |
| POST | `/google` | none | `{ credential }` (Google ID token) → logs in an existing user, or returns `{ needsSetup, setupToken, profile }` |
| POST | `/google/complete` | setup token | `multipart/form-data`: `setupToken, role, phoneNumber, name?, bio?, file?` → creates the account |
| POST | `/forgot` | none | `{ email }` → always a generic success message; emails a reset link if the account exists |
| POST | `/reset/:token` | reset token | `{ password }` |

### User Service: `/api/user`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| GET | `/me` | ✅ | Current user with skills |
| GET | `/:userId` | ✅ | Another user's profile |
| PUT | `/update/profile` | ✅ | `{ name?, phoneNumber?, bio? }` |
| PUT | `/update/pic` | ✅ | `multipart/form-data: file` |
| DELETE | `/delete/pic` | ✅ | Remove profile picture |
| PUT | `/update/resume` | ✅ | `multipart/form-data: file` (PDF) |
| POST | `/skill/add` | ✅ | `{ skillName }` |
| PUT | `/skill/delete` | ✅ | `{ skillName }` |
| POST | `/apply/job` | ✅ | `{ job_id }`: applies with the stored resume and starts the hiring pipeline |
| GET | `/application/all` | ✅ | My applications with status, OA and interview details |

### Job Service: `/api/job`

#### Jobs and companies

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/company/new` | ✅ recruiter | Create a company (logo upload) |
| DELETE | `/company/:companyId` | ✅ owner | Delete a company |
| GET | `/company/all` | ✅ | The recruiter's companies |
| GET | `/company/:id` | none | Company with its jobs |
| POST | `/new` | ✅ recruiter | Post a job |
| PUT | `/:jobId` | ✅ owner | Edit a job |
| DELETE | `/:jobId` | ✅ owner | Delete a job |
| GET | `/all` | none | Active jobs (title / location filters) |
| GET | `/:jobId` | none | Job detail |
| GET | `/application/:jobId` | ✅ owner | All applicants for a job |
| PUT | `/application/update/:id` | ✅ owner | `{ status }`: updates status and emails the candidate |

#### Hiring pipeline

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/internal/process-application/:id` | internal | Starts AI screening for a new application |
| PUT | `/:jobId/hiring` | ✅ owner | Update hiring settings (automation, thresholds, durations, slots) |
| POST | `/application/:id/screen` | ✅ owner | Re-run AI screening |
| PUT | `/application/:id/interview` | ✅ owner | Schedule or reschedule an interview (candidate emailed) |
| GET | `/assessment/:token` | OA token | Assessment info and questions (no answers) |
| POST | `/assessment/:token/start` | OA token | Start the timer |
| POST | `/assessment/:token/run` | OA token | Run code against the sample tests |
| POST | `/assessment/:token/submit` | OA token | Submit answers; graded on the server |
| POST | `/assessment/:token/proctor` | OA token | Report a proctoring event; returns the warning count |
| GET | `/interview/:token` | interview token | Available interview slots |
| POST | `/interview/:token/book` | interview token | Book a slot |

### Payment Service: `/api/payment`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/checkout` | ✅ | Create a Razorpay order (₹119) |
| POST | `/verify` | ✅ | Verify the payment signature and extend the subscription by 30 days |

### Utils Service: `/api/utils`

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/upload` | internal | `{ buffer, public_id? }` → Cloudinary upload (replaces the old file if `public_id` is given) |
| POST | `/delete` | internal | `{ public_id }` → delete a Cloudinary file |
| GET | `/download?url=` | none | Serves a PDF **inline** so it opens in the browser. Only accepts files from this project's Cloudinary account |
| POST | `/career` | none | `{ skills }` → AI career guidance |
| POST | `/resume-analyser` | none | `{ pdfBase64 }` → AI ATS analysis |
| POST | `/send-mail` | internal key or QStash signature | `{ to, subject, html }` → sends through Brevo |

---

## Hiring Pipeline Deep Dive

```mermaid
sequenceDiagram
    participant C as Candidate
    participant U as User service
    participant J as Job service
    participant G as Gemini
    participant R as Code runner
    participant M as Utils (mail)

    C->>U: Apply (one click)
    U->>J: POST /internal/process-application/:id
    J->>G: Resume PDF + job description
    G-->>J: { score, summary, matched, missing }
    alt score >= threshold
        J->>M: "You're shortlisted" + unique OA link
        C->>J: Open OA, camera on, start timer
        loop During the test
            C->>J: Run code on samples
            J->>R: Execute
            C-->>J: Proctoring events (max 3 warnings)
        end
        C->>J: Submit
        J->>R: Run hidden tests
        J->>J: Grade MCQs + code (out of 100)
        alt score >= pass mark
            J->>J: Book earliest free slot (unique per job)
            J->>M: Interview email to candidate + recruiter (Jitsi link)
        else below pass mark
            J->>M: Result email with tips
        end
    else score < threshold
        J->>M: "Not shortlisted" email with tips
    end
```

Key design decisions:

- **One paper per job:** the assessment is generated once and stored in `assessments`, then copied onto each attempt so later edits to the job can't change a test that's in progress.
- **Answers stay on the server:** the browser only receives questions, options and sample tests.
- **Race-safe updates:** status changes use conditional `UPDATE ... WHERE status = ...`, and interview slots use a partial unique index on `(job_id, interview_at)`, so double clicks or simultaneous submissions can't create duplicates.
- **Fair grading when the runner is down:** if the code runner itself fails, those questions are flagged and left out of the score instead of counting as 0.
- **Automation can be switched off:** with `auto_hiring` off, applications are still scored, but the recruiter decides every step.

---

## Code Runner Deep Dive

Candidate code is never executed directly on the server. `services/job/src/hiring/runner.ts` supports three backends, chosen with `CODE_RUNNER`:

| `CODE_RUNNER` | Where code runs | Best for |
|---|---|---|
| `jdoodle` | JDoodle compiler API (free plan with a daily limit) | **Production on Render** |
| `judge0` | Judge0 (RapidAPI or self-hosted) | Production with a paid or self-hosted Judge0 |
| `docker` (default) | Throw-away Docker container: no network, read-only file system, 256 MB RAM, 1 CPU, process limit, 3-second time limit | Local development with Docker Desktop |

Each test result is one of `passed`, `wrong_answer`, `compile_error`, `runtime_error`, `timeout` or `runner_error`. Output comparison ignores trailing spaces and blank lines.

---

## Authentication Flow Deep Dive

```mermaid
sequenceDiagram
    participant B as Browser
    participant G as Google
    participant A as Auth service
    participant DB as Postgres
    participant S as Any protected service

    alt Email + password
        B->>A: POST /login { email, password }
        A->>DB: Find user, bcrypt.compare
    else Google
        B->>G: Sign in with Google (popup)
        G-->>B: Signed ID token
        B->>A: POST /google { credential }
        A->>G: Verify signature + audience (GOOGLE_CLIENT_ID)
        A->>DB: Find user by email
        opt New user
            A-->>B: setupToken (30 min)
            B->>A: POST /google/complete (role, phone, resume)
        end
    end
    A-->>B: JWT { id } (15 days)
    B->>S: Authorization: Bearer <jwt>
    S->>S: jwt.verify(token, JWT_SEC)
    S->>DB: Load fresh user data
```

- The JWT only contains the user ID, so every request loads fresh data and role or subscription changes apply immediately.
- **All services must share the same `JWT_SEC`**, otherwise a login from the auth service is rejected by the others.
- Google accounts get an unusable random password hash; they can set a real password later with "Forgot password".

---

## Email Delivery Deep Dive

`auth` and `job` never talk to an email provider directly. They hand the message to the **utils** service, which sends it through **Brevo**.

| Setting | Behaviour |
|---|---|
| `MAIL_MODE=direct` | The service posts the email straight to `utils /api/utils/send-mail`, authenticated with `INTERNAL_MAIL_KEY`. Simple and works everywhere (used in production). |
| `MAIL_MODE` unset | The email is published to **Upstash QStash**, which delivers it to utils with a signed request and retries on failure. Needs utils to be publicly reachable. |

Inside utils, if `BREVO_SMTP_LOGIN` and `BREVO_SMTP_KEY` are set, mail goes through the Brevo **SMTP relay**; otherwise it uses the Brevo **REST API** (`BREVO_API_KEY`). Some hosts block outgoing SMTP ports on free plans; in that case leave the SMTP variables unset so the REST API is used.

The send-mail route reads the **raw** request body (it is registered before `express.json()`), because QStash signs the exact bytes it sends.

---

## Security

- **Internal-only endpoints:** Cloudinary upload and delete, mail sending and pipeline triggers require the shared `INTERNAL_MAIL_KEY`, so strangers can't upload, delete other users' files or send email through the service.
- **PDF proxy allow-list:** `/download` only fetches `https://res.cloudinary.com/<your-cloud>/...` URLs and refuses redirects, so it can't be used as an open proxy.
- **OA integrity:** answers and hidden tests stay on the server; tokens are random 48-character strings, single-use and time-limited; the timer and warning count are enforced on the server.
- **Safe AI output:** AI text is rendered as plain text, never injected as HTML.
- **Secrets only in environment variables:** `.env` files are git-ignored; nothing secret is committed.
- **Passwords:** hashed with bcrypt; reset tokens expire after 15 minutes and are deleted after use.

---

## Running Locally

### Prerequisites

- Node.js 20+
- A [Neon](https://neon.tech) Postgres database (free)
- Keys for [Google AI Studio](https://aistudio.google.com/apikey) (Gemini), [Cloudinary](https://cloudinary.com), [Brevo](https://brevo.com) and [Razorpay](https://razorpay.com) (test mode)
- Optional: [JDoodle](https://www.jdoodle.com/compiler-api) or Docker Desktop for grading coding questions, a Google OAuth Client ID for Google sign-in, Redis for reset tokens

### 1. Clone and install

```bash
git clone https://github.com/sumitDev11/HireHaven.git
cd HireHaven

for s in auth user job payment utils; do (cd services/$s && npm install); done
cd frontend && npm install && cd ..
```

### 2. Environment variables

Create a `.env` file in each service folder. **Use the same `JWT_SEC` and `INTERNAL_MAIL_KEY` everywhere.**

**`services/auth/.env`**
```env
PORT=5000
DB_URL=postgresql://<neon-connection-string>
JWT_SEC=<long random string>
UPLOAD_SERVICE=http://localhost:5001
Frontend_Url=http://localhost:3000
MAIL_MODE=direct
INTERNAL_MAIL_KEY=<shared random string>
EMAIL_LOGO_URL=<public URL of your logo>
GOOGLE_CLIENT_ID=<xxxx.apps.googleusercontent.com>   # optional
Redis_url=<redis connection string>                  # optional
QSTASH_URL=https://qstash-us-east-1.upstash.io       # only if MAIL_MODE is unset
QSTASH_TOKEN=<upstash qstash token>                  # only if MAIL_MODE is unset
```

**`services/user/.env`**
```env
PORT=5002
DB_URL=postgresql://<neon-connection-string>
JWT_SEC=<same as auth>
UPLOAD_SERVICE=http://localhost:5001
JOB_SERVICE=http://localhost:5003
INTERNAL_MAIL_KEY=<same as auth>
```

**`services/job/.env`**
```env
PORT=5003
DB_URL=postgresql://<neon-connection-string>
JWT_SEC=<same as auth>
UPLOAD_SERVICE=http://localhost:5001
Frontend_Url=http://localhost:3000
MAIL_MODE=direct
INTERNAL_MAIL_KEY=<same as auth>
API_KEY_GEMINI=<google ai studio key>
EMAIL_LOGO_URL=<public URL of your logo>

# Code runner: jdoodle | judge0 | docker
CODE_RUNNER=jdoodle
JDOODLE_CLIENT_ID=<jdoodle client id>
JDOODLE_CLIENT_SECRET=<jdoodle client secret>
# JUDGE0_URL=https://judge0-ce.p.rapidapi.com
# JUDGE0_KEY=<rapidapi key>
```

**`services/payment/.env`**
```env
PORT=5004
DB_URL=postgresql://<neon-connection-string>
JWT_SEC=<same as auth>
Razorpay_Key=<razorpay key id>
Razorpay_Secret=<razorpay key secret>
```

**`services/utils/.env`**
```env
PORT=5001
CLOUD_NAME=<cloudinary cloud name>
API_KEY=<cloudinary api key>
API_SECRET=<cloudinary api secret>
API_KEY_GEMINI=<google ai studio key>
INTERNAL_MAIL_KEY=<same as auth>
BREVO_SENDER_EMAIL=<verified sender email>
BREVO_SMTP_LOGIN=<brevo smtp login>      # SMTP relay, or...
BREVO_SMTP_KEY=<brevo smtp key>
BREVO_API_KEY=<brevo api key>            # ...REST API if SMTP is unset
QSTASH_CURRENT_SIGNING_KEY=<optional>
QSTASH_NEXT_SIGNING_KEY=<optional>
```

**`frontend/.env.local`**
```env
NEXT_PUBLIC_AUTH_SERVICE=http://localhost:5000
NEXT_PUBLIC_USER_SERVICE=http://localhost:5002
NEXT_PUBLIC_JOB_SERVICE=http://localhost:5003
NEXT_PUBLIC_PAYMENT_SERVICE=http://localhost:5004
NEXT_PUBLIC_UTILS_SERVICE=http://localhost:5001
NEXT_PUBLIC_GOOGLE_CLIENT_ID=<same client id as auth>   # optional; hides the Google button if unset
```

> **`UPLOAD_SERVICE` must point to the utils service** in auth, user and job. They all upload files and send email through it.

### 3. Run everything

Each service has a `dev` script (TypeScript watch + nodemon). Open 6 terminals:

```bash
cd services/auth    && npm run dev
cd services/utils   && npm run dev
cd services/user    && npm run dev
cd services/job     && npm run dev
cd services/payment && npm run dev
cd frontend         && npm run dev
```

Open <http://localhost:3000>.

### 4. Google sign-in (optional)

1. In [Google Cloud Console](https://console.cloud.google.com), go to **APIs & Services → Credentials → Create OAuth client ID → Web application**.
2. Under **Authorized JavaScript origins**, add `http://localhost:3000` (and your production URL later). Redirect URIs aren't used by this login method.
3. Put the Client ID in `GOOGLE_CLIENT_ID` (auth) and `NEXT_PUBLIC_GOOGLE_CLIENT_ID` (frontend). The client secret is not needed.

---

## Deploying to Production

| Component | Host |
|---|---|
| Frontend | **Vercel** (root directory `frontend`) |
| 5 backend services | **Render** free web services, one per `services/*` folder |
| Database | **Neon** Postgres |
| Code runner | **JDoodle** free plan (Render has no Docker) |
| Email | **Brevo** |

### Render (repeat for each service)

1. **New → Web Service** and connect the GitHub repo.
2. **Root Directory:** `services/utils` (then `job`, `user`, `auth`, `payment`). Deploy utils first, since the others need its URL.
3. **Build Command:** `npm run build`  ·  **Start Command:** `npm start`
4. **Environment:** paste the service's `.env` with these changes:
   - delete `PORT` (Render sets it)
   - `UPLOAD_SERVICE` = your utils URL; `JOB_SERVICE` (user) = your job URL
   - `MAIL_MODE=direct`, `CODE_RUNNER=jdoodle` (job)
   - same `JWT_SEC` and `INTERNAL_MAIL_KEY` in every service

### Vercel

1. Import the repo and set **Root Directory** to `frontend`.
2. Add all `NEXT_PUBLIC_*` variables with your Render URLs (no trailing `/`).
3. Deploy. These variables are built into the site, so **redeploy after changing them**.

### After the first deploy

- Set `Frontend_Url` on **auth** and **job** to your Vercel URL (used in email links).
- Add your Vercel URL to **Authorized JavaScript origins** in Google Cloud Console.
- Optional: add an uptime monitor that pings each service's `/` every 5 to 10 minutes to reduce cold starts.

---

## Known Limitations

- **Cold starts** on Render's free tier (30 to 60 seconds after idle).
- **JDoodle free plan** has a daily execution limit; each test case uses one run, so heavy assessment traffic needs a paid plan or self-hosted Judge0.
- **AI output can vary.** Screening scores and generated questions come from Gemini; recruiters can re-screen, adjust thresholds or turn automation off.
- **Browser-based proctoring** deters casual cheating but can't stop a determined cheater with a second device.
- **No automated test suite yet;** features were verified with type checks, production builds, scripted API checks and browser testing.
- **One shared database** for all services; a strict microservices setup would give each service its own.

---

## Roadmap

- AI mock-interview simulator
- Skill assessments with certificates
- Recruiter analytics (funnel, time-to-hire)
- Salary insights by skills and location
- Calendar invites (`.ics`) for interviews
- Automated tests and CI

---

## License

This project is provided as-is for educational and portfolio purposes.
