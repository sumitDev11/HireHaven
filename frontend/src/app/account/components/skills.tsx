"use client";
import { useAppData } from "@/context/AppContext";
import { AccontProps } from "@/type";
import { Award, Plus, X } from "lucide-react";
import React, { useState } from "react";
import { EmptyState, SectionCard } from "@/components/ui-kit";

const Skills: React.FC<AccontProps> = ({ user, isYourAccount }) => {
  const { addSkill, btnLoading, removeSkill } = useAppData();
  const [skill, setSkill] = useState("");

  const addSkillHandler = () => {
    if (!skill.trim()) return;
    addSkill(skill.trim(), setSkill);
  };

  const removeSkillHandler = (s: string) => {
    if (confirm(`Remove "${s}" from your skills?`)) removeSkill(s);
  };

  const skills = user.skills || [];

  return (
    <SectionCard
      icon={Award}
      tone="from-fuchsia-500 to-purple-600"
      title={isYourAccount ? "Your skills" : "Skills"}
      subtitle={
        skills.length
          ? `${skills.length} skill${skills.length === 1 ? "" : "s"}${isYourAccount ? " · used to match you with jobs" : ""}`
          : undefined
      }
    >
      {isYourAccount && (
        <form
          onSubmit={(e) => {
            e.preventDefault();
            addSkillHandler();
          }}
          className="mb-5 flex gap-2"
        >
          <input
            type="text"
            placeholder="Add a skill, e.g. React"
            aria-label="New skill"
            className="h-10 min-w-0 flex-1 rounded-xl border border-slate-200 dark:border-white/10 bg-slate-50 dark:bg-slate-800/60 px-3 text-sm outline-none focus:border-indigo-400 focus:ring-2 focus:ring-indigo-500/20"
            value={skill}
            onChange={(e) => setSkill(e.target.value)}
          />
          <button
            type="submit"
            disabled={!skill.trim() || btnLoading}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-4 text-sm font-semibold text-white disabled:opacity-50"
          >
            <Plus size={16} /> Add
          </button>
        </form>
      )}

      {skills.length > 0 ? (
        <div className="flex flex-wrap gap-2">
          {skills.map((s) => (
            <span
              key={s}
              className="group inline-flex items-center gap-1.5 rounded-full border border-indigo-100 dark:border-indigo-500/20 bg-gradient-to-r from-indigo-50 to-violet-50 dark:from-indigo-500/10 dark:to-violet-500/10 py-1.5 pl-3.5 pr-2 text-sm font-medium text-indigo-800 dark:text-indigo-200"
            >
              {s}
              {isYourAccount && (
                <button
                  onClick={() => removeSkillHandler(s)}
                  aria-label={`Remove ${s}`}
                  className="flex h-5 w-5 items-center justify-center rounded-full text-indigo-400 opacity-60 transition hover:bg-red-100 hover:text-red-600 group-hover:opacity-100 dark:hover:bg-red-500/20"
                >
                  <X size={12} />
                </button>
              )}
            </span>
          ))}
        </div>
      ) : (
        <EmptyState
          icon={Award}
          title={isYourAccount ? "No skills added yet" : "No skills listed"}
          text={isYourAccount ? "Add your top skills so recruiters and our AI can match you better." : undefined}
        />
      )}
    </SectionCard>
  );
};

export default Skills;
