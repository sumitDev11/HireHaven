"use client";

import { Job } from "@/type";
import { job_service } from "@/context/AppContext";
import axios from "axios";
import {
  ArrowUpRight,
  Building,
  Car,
  Factory,
  GraduationCap,
  HeartPulse,
  Landmark,
  Megaphone,
  Monitor,
  Plug,
  Shirt,
  Truck,
} from "lucide-react";
import Link from "next/link";
import React, { useEffect, useState } from "react";
import { SectionHeading } from "./marketing";

const industries = [
  { title: "Manufacturing", icon: Factory, keywords: ["manufacturing"], tone: "from-slate-500 to-slate-700" },
  { title: "Fashion", icon: Shirt, keywords: ["fashion"], tone: "from-pink-400 to-rose-600" },
  { title: "Electronics", icon: Plug, keywords: ["electronics"], tone: "from-amber-400 to-orange-500" },
  { title: "Advertising / PR", icon: Megaphone, keywords: ["advertising", "pr"], tone: "from-fuchsia-500 to-purple-600" },
  { title: "Information Technology", icon: Monitor, keywords: ["information technology", "it "], tone: "from-blue-500 to-indigo-600" },
  { title: "Courier / Logistics", icon: Truck, keywords: ["courier", "logistics"], tone: "from-yellow-400 to-amber-600" },
  { title: "Automobile", icon: Car, keywords: ["automobile", "automotive"], tone: "from-red-500 to-rose-600" },
  { title: "Education / Training", icon: GraduationCap, keywords: ["education", "training"], tone: "from-cyan-400 to-sky-600" },
  { title: "Banking & Finance", icon: Landmark, keywords: ["banking", "financial"], tone: "from-emerald-500 to-green-600" },
  { title: "Health & Fitness", icon: HeartPulse, keywords: ["health", "fitness"], tone: "from-teal-400 to-emerald-600" },
];

const PopularIndustries = () => {
  const [jobs, setJobs] = useState<Job[]>([]);

  useEffect(() => {
    axios
      .get(`${job_service}/api/job/all`)
      .then(({ data }) => setJobs(data))
      .catch((error) => console.log(error));
  }, []);

  const getCount = (keywords: string[]) =>
    jobs.filter((job) => {
      const text = `${job.role} ${job.title}`.toLowerCase();
      return keywords.some((keyword) => text.includes(keyword));
    }).length;

  return (
    <section className="relative overflow-hidden py-16 md:py-24">
      <div className="container relative mx-auto px-4">
        <SectionHeading
          eyebrow="Explore sectors"
          icon={Building}
          title="Popular"
          highlight="industries"
          subtitle="Jump straight to openings in the field you care about."
        />

        <div className="mx-auto mt-12 grid max-w-6xl grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {industries.map(({ title, icon: Icon, keywords, tone }) => {
            const count = getCount(keywords);
            return (
              <Link
                key={title}
                href={`/jobs?title=${encodeURIComponent(keywords[0])}`}
                className="group relative overflow-hidden rounded-3xl border border-slate-200/80 dark:border-white/10 bg-white/85 dark:bg-slate-900/70 p-5 backdrop-blur transition duration-300 hover:-translate-y-1.5 hover:border-transparent hover:shadow-[0_24px_50px_-24px_rgba(79,70,229,0.55)]"
              >
                {/* colour wash on hover */}
                <span aria-hidden className={`absolute inset-0 bg-gradient-to-br ${tone} opacity-0 transition-opacity duration-300 group-hover:opacity-[0.08]`} />
                <span
                  className={`relative flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${tone} text-white shadow-[inset_0_-5px_10px_rgba(0,0,0,0.18),inset_0_3px_8px_rgba(255,255,255,0.4)] transition-transform duration-300 group-hover:scale-110 group-hover:-rotate-6`}
                >
                  <Icon size={22} />
                </span>
                <h3 className="relative mt-4 font-bold leading-snug">{title}</h3>
                <div className="relative mt-2 flex items-center justify-between">
                  <span className="text-sm text-muted-foreground">
                    {count} {count === 1 ? "job" : "jobs"}
                  </span>
                  <ArrowUpRight
                    size={16}
                    className="text-muted-foreground transition-all group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-indigo-600"
                  />
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
};

export default PopularIndustries;
