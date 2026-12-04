"use client";
import { CalendarCheck, ClipboardCheck, Route, Send, UserPlus } from "lucide-react";
import { SectionHeading, StepsTimeline } from "./marketing";

const steps = [
  {
    icon: UserPlus,
    title: "Create your profile",
    description: "Sign up in a minute, add your skills and upload your resume.",
  },
  {
    icon: Send,
    title: "Apply in one click",
    description: "Find a role you like and hit Easy Apply and our AI screens your resume instantly.",
  },
  {
    icon: ClipboardCheck,
    title: "Take the assessment",
    description: "Shortlisted? Complete a short proctored online test for the role.",
  },
  {
    icon: CalendarCheck,
    title: "Interview & get hired",
    description: "Your interview is scheduled automatically. Join the video call and land the offer.",
  },
];

const HowItWorks = () => {
  return (
    <section className="relative overflow-hidden py-16 md:py-24">
      <div aria-hidden className="pointer-events-none absolute inset-0 bg-gradient-to-b from-transparent via-indigo-50/60 to-transparent dark:via-indigo-950/20" />
      <div className="container relative mx-auto px-4">
        <SectionHeading
          eyebrow="Simple steps"
          icon={Route}
          title="How it"
          highlight="works"
          subtitle="From sign-up to offer letter, HireHeaven handles the busywork so you can focus on landing the job."
        />
        <div className="mt-14">
          <StepsTimeline steps={steps} />
        </div>
      </div>
    </section>
  );
};

export default HowItWorks;
