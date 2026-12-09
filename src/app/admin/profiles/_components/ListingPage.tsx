"use client";

import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "../../../layout-shell";
import { CampaignCard, ArenaCard } from "./ListingCards";
import { Pagination } from "./Pagination";
import { api } from "@/lib/api-client";

const PAGE_SIZE = 10;

const CONFIG = {
  campaign: {
    endpoint: "/admin/campaigns",
    title: "All Campaigns",
    subtitle: "Every campaign brands have created on the platform",
    noun: "campaigns",
    statuses: ["all", "active", "draft", "completed", "cancelled"],
    searchFields: (x: any) => [x.title, x.companyName, x.category, x.campaignType],
  },
  arena: {
    endpoint: "/admin/arenas",
    title: "All Arenas",
    subtitle: "Every arena brands have created on the platform",
    noun: "arenas",
    statuses: ["all", "active", "paused", "draft", "completed", "cancelled"],
    searchFields: (x: any) => [x.title, x.companyName, x.businessName, x.category],
  },
} as const;

/** Admin list of every campaign or arena, with a status filter, search and paging. */
export function ListingPage({ kind }: { kind: "campaign" | "arena" }) {
  const cfg = CONFIG[kind];
  const { user } = useAuth();
  const [status, setStatus] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);

  const { data, isLoading, error } = useQuery({
    queryKey: ["admin-listing", kind],
    queryFn: async () => {
      const res = await api(cfg.endpoint);
      const json = await res.json() as any;
      if (!json.success) throw new Error(json.error || json.message || "Failed to load");
      return json.data as any[];
    },
    enabled: user?.role === "admin",
  });

  if (user?.role !== "admin") {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <p className="text-primary/40">Admin access required.</p>
      </div>
    );
  }

  const all = data || [];
  const query = search.trim().toLowerCase();
  const list = all.filter((x) =>
    (status === "all" || x.status === status) &&
    (!query || cfg.searchFields(x).some((f) => typeof f === "string" && f.toLowerCase().includes(query)))
  );
  const pageCount = Math.max(1, Math.ceil(list.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const pageItems = list.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const goToPage = (next: number) => {
    setPage(next);
    window.scrollTo?.({ top: 0, behavior: "smooth" });
    document.querySelector("main")?.scrollTo({ top: 0, behavior: "smooth" });
  };
  const countWhere = (s: string) => all.filter((x) => x.status === s).length;
  const statusWord = status === "all" ? "" : `${status} `;

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-10">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-foreground">{cfg.title}</h1>
          <p className="text-muted-foreground text-sm mt-1">{cfg.subtitle}</p>
        </div>
        <div role="tablist" aria-label="Status" className="flex gap-1 p-1 bg-primary/5 border border-primary/10 rounded-xl w-fit max-w-full overflow-x-auto shrink-0">
          {cfg.statuses.map((s) => (
            <button
              key={s}
              role="tab"
              aria-selected={status === s}
              onClick={() => { setStatus(s); setPage(1); }}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold capitalize whitespace-nowrap transition-colors cursor-pointer ${status === s ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-3 divide-x divide-primary/10 bg-primary/5 border border-primary/10 rounded-2xl">
        {[
          { label: `Total ${cfg.noun}`, val: all.length },
          { label: "Active", val: countWhere("active") },
          { label: "Completed", val: countWhere("completed") },
        ].map((m) => (
          <div key={m.label} className="px-5 py-4">
            <p className="text-[11px] uppercase font-semibold text-muted-foreground tracking-wider truncate">{m.label}</p>
            <p className="text-2xl font-black text-foreground mt-1 tabular-nums">{m.val}</p>
          </div>
        ))}
      </div>

      <div className="relative w-full md:max-w-sm md:ml-auto">
        <svg className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z" />
        </svg>
        <input
          type="search"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
          placeholder="Search by title or brand…"
          aria-label={`Search ${cfg.noun}`}
          className="w-full pl-10 pr-4 py-2.5 text-sm bg-background border border-primary/20 rounded-xl text-foreground placeholder:text-muted-foreground outline-none focus:border-primary/50"
        />
      </div>

      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      ) : error ? (
        <div className="text-center py-16 text-primary/60 border border-dashed border-primary/20 rounded-2xl">
          Couldn&apos;t load {cfg.noun}: {(error as Error).message}
        </div>
      ) : (
        <div className="space-y-4">
          {list.length === 0 ? (
            <div className="text-center py-16 text-primary/40 border border-dashed border-primary/20 rounded-2xl">
              {query ? `No ${statusWord}${cfg.noun} match "${search.trim()}".` : `No ${statusWord}${cfg.noun} found.`}
            </div>
          ) : (
            pageItems.map((x) =>
              kind === "campaign" ? <CampaignCard key={x.id} campaign={x} /> : <ArenaCard key={x.id} arena={x} />
            )
          )}
          <Pagination page={currentPage} pageSize={PAGE_SIZE} total={list.length} onPageChange={goToPage} />
        </div>
      )}
    </div>
  );
}
