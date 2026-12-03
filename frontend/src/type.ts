import React, { ReactNode } from "react";

export interface JobOptions {
  title: string;
  responsibilities: string;
  why: string;
}

export interface SkillsToLearn {
  title: string;
  why: string;
  how: string;
}

export interface SkillCategory {
  category: string;
  skills: SkillsToLearn[];
}

export interface LearningApproach {
  title: string;
  points: string[];
}

export interface CareerGuideResponse {
  summary: string;
  jobOptions: JobOptions[];
  skillsToLearn: SkillCategory[];
  learningApproach: LearningApproach;
}

export interface ScoreBreakdown {
  formatting: { score: number; feedback: string };
  keywords: { score: number; feedback: string };
  structure: { score: number; feedback: string };
  readability: { score: number; feedback: string };
}

export interface Suggestion {
  category: string;
  issue: string;
  recommendation: string;
  priority: "high" | "medium" | "low";
}

export interface ResumeAnalysisResponse {
  atsScore: number;
  scoreBreakdown: ScoreBreakdown;
  suggestions: Suggestion[];
  strengths: string[];
  summary: string;
}

export interface User {
  user_id: number;
  name: string;
  email: string;
  phone_number: string;
  role: "jobseeker" | "recruiter";
  bio: string | null;
  resume: string | null;
  resume_public_id: string | null;
  profile_pic: string | null;
  profile_pic_public_id: string | null;
  skills: string[];
  subscription: string | null;
}

export interface AppContextType {
  user: User | null;
  loading: boolean;
  btnLoading: boolean;
  isAuth: boolean;
  setUser: React.Dispatch<React.SetStateAction<User | null>>;
  setLoading: React.Dispatch<React.SetStateAction<boolean>>;
  setIsAuth: React.Dispatch<React.SetStateAction<boolean>>;
  logoutUser: () => Promise<void>;
  updateProfilePic: (formData: any) => Promise<void>;
  deleteProfilePic: () => Promise<void>;
  updateResume: (formData: any) => Promise<void>;
  updateUser: (name: string, phoneNumber: string, bio: string) => Promise<void>;
  addSkill: (
    skill: string,
    setSkill: React.Dispatch<React.SetStateAction<string>>
  ) => Promise<void>;
  removeSkill: (skill: string) => Promise<void>;
  applyJob: (job_id: number) => Promise<void>;
  applications: Application[];
  fetchApplications: () => Promise<void>;
}

export interface AppProviderProps {
  children: ReactNode;
}

export interface AccontProps {
  user: User;
  isYourAccount: boolean;
}

export interface Job {
  job_id: number;
  title: string;
  description: string;
  salary: number | null;
  location: string | null;
  job_type: "Full-time" | "Part-time" | "Contract" | "Internship";
  openings: number;
  role: string;
  work_location: "On-site" | "Remote" | "Hybrid";
  company_id: number;
  company_name: string;
  company_logo: string;
  posted_by_recuriter_id: number;
  created_at: string;
  is_active: boolean;
  // automated hiring settings
  auto_hiring?: boolean;
  shortlist_threshold?: number;
  oa_pass_mark?: number;
  oa_duration_min?: number;
  interview_duration_min?: number;
  interview_slots?: string[];
}

export interface Company {
  company_id: string;
  name: string;
  description: string;
  website: string;
  logo: string;
  logo_public_id: string;
  recruiter_id: number;
  created_at: string;
  jobs?: Job[];
}

export type ApplicationStatus =
  | "Submitted"
  | "Shortlisted"
  | "OA Passed"
  | "Interview Scheduled"
  | "Rejected"
  | "Hired";

export interface ResumeFeedback {
  score: number;
  summary: string;
  matched_skills: string[];
  missing_skills: string[];
}

export interface OAResult {
  score: number;
  late?: boolean;
  sections: Record<string, { correct: number; total: number }>;
  dsa: { title: string; passed: number; total: number; language: string; status: string }[];
}

export interface Application {
  application_id: number;
  job_id: number;
  applicant_id: number;
  applicant_email: string;
  status: ApplicationStatus;
  resume: string;
  applied_at: string;
  subscribed: boolean;
  job_title: string;
  job_salary: number;
  job_location: string;
  // automated hiring pipeline
  resume_score?: number | null;
  resume_feedback?: ResumeFeedback | null;
  oa_token?: string | null;
  oa_sent_at?: string | null;
  oa_started_at?: string | null;
  oa_submitted_at?: string | null;
  oa_score?: number | null;
  oa_result?: OAResult | null;
  interview_token?: string | null;
  interview_at?: string | null;
  interview_link?: string | null;
  // OA proctoring
  proctor_warnings?: number;
  proctor_terminated?: boolean;
  proctor_events?: ProctorEvent[];
}

export interface ProctorEvent {
  type: string;
  label: string;
  at: string;
  counted: boolean;
  warning_no?: number;
  detail?: string;
  snapshot?: string;
}
