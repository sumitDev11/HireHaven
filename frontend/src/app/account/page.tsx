"use client";
import Loading from "@/components/loading";
import { useAppData } from "@/context/AppContext";
import React, { useEffect } from "react";
import Info from "./components/info";
import Skills from "./components/skills";
import Company from "./components/company";
import { useRouter } from "next/navigation";
import AppliedJobs from "./components/appliedJobs";
import { PageBackdrop } from "@/components/ui-kit";

const AccountPage = () => {
  const { isAuth, user, loading, applications, fetchApplications } = useAppData();
  const router = useRouter();

  // Refresh application statuses every time the account page opens,
  // so a recruiter's "Hired"/"Rejected" update shows without a full reload.
  useEffect(() => {
    if (user?.role === "jobseeker") fetchApplications();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.role]);

  useEffect(() => {
    if (!isAuth && !loading) router.push("/login");
  }, [isAuth, router, loading]);

  if (loading) return <Loading />;
  if (!user) return null;

  return (
    <PageBackdrop>
      <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        <Info user={user} isYourAccount={true} />

        {user.role === "jobseeker" && (
          <div className="grid items-start gap-6 lg:grid-cols-[1fr_360px]">
            <AppliedJobs applications={applications} />
            <div className="lg:sticky lg:top-24">
              <Skills user={user} isYourAccount={true} />
            </div>
          </div>
        )}

        {user.role === "recruiter" && <Company />}
      </div>
    </PageBackdrop>
  );
};

export default AccountPage;
