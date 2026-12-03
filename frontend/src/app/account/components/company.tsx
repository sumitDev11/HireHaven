"use client";
import { job_service, useAppData } from "@/context/AppContext";
import React, { useEffect, useRef, useState } from "react";
import Cookies from "js-cookie";
import axios from "axios";
import toast from "react-hot-toast";
import Loading from "@/components/loading";
import { Briefcase, Building2, ExternalLink, FileText, Globe, Image as ImageIcon, Plus, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Company as CompanyType } from "@/type";
import Link from "next/link";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { EmptyState, SectionCard, Skeleton } from "@/components/ui-kit";

const MAX_COMPANIES = 3;

const Company = () => {
  const { loading } = useAppData();
  const addRef = useRef<HTMLButtonElement | null>(null);

  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [website, setWebsite] = useState("");
  const [logo, setLogo] = useState<File | null>(null);
  const [btnLoading, setBtnLoading] = useState(false);
  const [companies, setCompanies] = useState<CompanyType[]>([]);
  const [companyLoading, setCompanyLoading] = useState(true);

  const token = Cookies.get("token");

  const clearData = () => {
    setName("");
    setDescription("");
    setWebsite("");
    setLogo(null);
  };

  async function fetchCompanies() {
    try {
      const { data } = await axios.get(`${job_service}/api/job/company/all`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      setCompanies(data);
    } catch (error) {
      console.log(error);
    } finally {
      setCompanyLoading(false);
    }
  }

  async function addCompanyHandler() {
    if (!name || !description || !website || !logo) {
      return toast.error("Please provide all details");
    }
    const formData = new FormData();
    formData.append("name", name);
    formData.append("description", description);
    formData.append("website", website);
    formData.append("file", logo);
    try {
      setBtnLoading(true);
      const { data } = await axios.post(`${job_service}/api/job/company/new`, formData, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success(data.message);
      clearData();
      fetchCompanies();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Could not add company");
    } finally {
      setBtnLoading(false);
    }
  }

  async function deleteCompany(id: string) {
    if (!confirm("Delete this company? All its jobs will be removed too.")) return;
    try {
      setBtnLoading(true);
      const { data } = await axios.delete(`${job_service}/api/job/company/${id}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      toast.success(data.message);
      fetchCompanies();
    } catch (error: any) {
      toast.error(error.response?.data?.message || "Could not delete company");
    } finally {
      setBtnLoading(false);
    }
  }

  useEffect(() => {
    fetchCompanies();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (loading) return <Loading />;

  return (
    <>
      <SectionCard
        icon={Building2}
        tone="from-indigo-500 to-violet-600"
        title="My companies"
        subtitle="Open a company to post jobs and manage applicants"
        action={
          companies.length < MAX_COMPANIES && (
            <button
              onClick={() => addRef.current?.click()}
              className="hh-shine inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-4 text-sm font-semibold text-white shadow-md shadow-indigo-500/25"
            >
              <Plus size={16} /> Add company
            </button>
          )
        }
      >
        {/* usage meter */}
        <div className="mb-5 flex items-center gap-3">
          <div className="h-2 flex-1 overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
            <div
              className="h-full rounded-full bg-gradient-to-r from-blue-600 to-violet-600 transition-all"
              style={{ width: `${(companies.length / MAX_COMPANIES) * 100}%` }}
            />
          </div>
          <span className="text-xs font-medium text-muted-foreground">
            {companies.length}/{MAX_COMPANIES} companies
          </span>
        </div>

        {companyLoading ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {[0, 1].map((i) => (
              <div key={i} className="rounded-2xl border border-slate-200 dark:border-white/10 p-4">
                <div className="flex gap-3">
                  <Skeleton className="h-14 w-14 rounded-2xl" />
                  <div className="flex-1 space-y-2">
                    <Skeleton className="h-5 w-1/2" />
                    <Skeleton className="h-4 w-full" />
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : companies.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2">
            {companies.map((c) => (
              <div
                key={c.company_id}
                className="group flex flex-col rounded-2xl border border-slate-200/80 dark:border-white/10 bg-white dark:bg-slate-900 p-4 transition hover:-translate-y-0.5 hover:border-indigo-300 hover:shadow-[0_16px_36px_-20px_rgba(79,70,229,0.55)]"
              >
                <div className="flex items-start gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={c.logo}
                    alt=""
                    className="h-14 w-14 shrink-0 rounded-2xl border border-slate-200 dark:border-white/10 bg-white object-cover"
                  />
                  <div className="min-w-0 flex-1">
                    <h3 className="truncate text-base font-bold">{c.name}</h3>
                    <a
                      href={c.website}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex max-w-full items-center gap-1 truncate text-xs text-indigo-600 dark:text-indigo-300 hover:underline"
                    >
                      <Globe size={11} className="shrink-0" />
                      <span className="truncate">{c.website.replace(/^https?:\/\//, "")}</span>
                    </a>
                  </div>
                </div>
                <p className="mt-3 line-clamp-2 flex-1 text-sm text-muted-foreground">{c.description}</p>
                <div className="mt-4 flex gap-2">
                  <Link
                    href={`/company/${c.company_id}`}
                    className="inline-flex h-9 flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-50 dark:bg-indigo-500/15 text-sm font-semibold text-indigo-700 dark:text-indigo-300 transition hover:bg-indigo-100 dark:hover:bg-indigo-500/25"
                  >
                    <Briefcase size={14} /> Manage jobs <ExternalLink size={12} />
                  </Link>
                  <button
                    onClick={() => deleteCompany(c.company_id)}
                    disabled={btnLoading}
                    aria-label={`Delete ${c.name}`}
                    className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-slate-200 dark:border-white/10 text-red-500 transition hover:border-red-300 hover:bg-red-50 dark:hover:bg-red-500/10 disabled:opacity-50"
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={Building2}
            title="No companies yet"
            text="Add your first company to start posting jobs and hiring with AI screening."
            action={
              <button
                onClick={() => addRef.current?.click()}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-gradient-to-r from-blue-600 to-violet-600 px-5 text-sm font-semibold text-white"
              >
                <Plus size={15} /> Add company
              </button>
            }
          />
        )}
      </SectionCard>

      {/* Add Company Dialog */}
      <Dialog>
        <DialogTrigger asChild>
          <Button className="hidden" ref={addRef}></Button>
        </DialogTrigger>
        <DialogContent className="sm:max-w-[550px]">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-2xl">
              <Building2 className="text-indigo-600" /> Add new company
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-5 py-2">
            <div className="space-y-2">
              <Label htmlFor="name" className="flex items-center gap-2 text-sm font-medium">
                <Briefcase size={16} /> Company name
              </Label>
              <Input id="name" placeholder="e.g. Acme Technologies" className="h-11" value={name} onChange={(e) => setName(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description" className="flex items-center gap-2 text-sm font-medium">
                <FileText size={16} /> Description
              </Label>
              <textarea
                id="description"
                rows={3}
                placeholder="What does your company do?"
                className="w-full rounded-md border bg-transparent px-3 py-2 text-sm outline-none focus-visible:ring-2 focus-visible:ring-indigo-500/40"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="website" className="flex items-center gap-2 text-sm font-medium">
                <Globe size={16} /> Website
              </Label>
              <Input id="website" type="url" placeholder="https://example.com" className="h-11" value={website} onChange={(e) => setWebsite(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="logo" className="flex items-center gap-2 text-sm font-medium">
                <ImageIcon size={16} /> Company logo
              </Label>
              <Input
                id="logo"
                type="file"
                accept="image/*"
                className="h-11 cursor-pointer"
                onChange={(e: React.ChangeEvent<HTMLInputElement>) => setLogo(e.target.files?.[0] || null)}
              />
            </div>
          </div>
          <DialogFooter>
            <Button disabled={btnLoading} onClick={addCompanyHandler} className="h-11 w-full">
              {btnLoading ? "Adding company…" : "Add company"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
};

export default Company;
