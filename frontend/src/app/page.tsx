"use client";
import CarrerGuide from "@/components/carrer-guide";
import Hero from "@/components/hero";
import HowItWorks from "@/components/how-it-works";
import JobCategories from "@/components/job-categories";
import PopularIndustries from "@/components/popular-industries";
import ResumeAnalyzer from "@/components/resume-analyser";
import WhyChooseUs from "@/components/why-choose-us";
import React from "react";

// The home page needs no user data, so it renders immediately instead of
// waiting for the user service.
const Home = () => {
  return (
    <div>
      <Hero />
       <JobCategories />
       <WhyChooseUs />
       <HowItWorks />     
      <ResumeAnalyzer />
      <PopularIndustries />   
      <CarrerGuide />
    </div>
  );
};

export default Home;
