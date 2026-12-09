"use client";

import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "../../layout-shell";
import { InfluencerAccountCard } from "./_components/InfluencerAccountCard";
import { BrandAccountCard } from "./_components/BrandAccountCard";
import { EditAccountModal } from "./_components/EditAccountModal";
import { Pagination } from "./_components/Pagination";
import { api } from "@/lib/api-client";

const PAGE_SIZE = 10;

export default function AdminProfilesPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [activeTab, setActiveTab] = useState<"influencer" | "brand">("influencer");
  const [filterStatus, setFilterStatus] = useState<"pending" | "verified" | "rejected">("pending");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [toast, setToast] = useState<{ msg: string; type: "success" | "error" } | null>(null);

  const [selectedAccount, setSelectedAccount] = useState<any>(null);
  const [selectedAccountType, setSelectedAccountType] = useState<"influencer" | "brand" | null>(null);
  const [isEditModalOpen, setIsEditModalOpen] = useState(false);

  const showToast = (msg: string, type: "success" | "error" = "success") => {
    setToast({ msg, type });
    setTimeout(() => setToast(null), 3500);
  };

  const { data, isLoading: loading } = useQuery({
    queryKey: ["admin-profiles", filterStatus],
    queryFn: async () => {
      const res = await api(`/admin/pending-profiles?status=${filterStatus}`);
      const json = await res.json() as any;
      if (!json.success) throw new Error(json.error || "Failed to load");
      return json.data;
    },
    enabled: user?.role === "admin",
  });

  const verifyMutation = useMutation({
    mutationFn: async ({ accountId, accountType, action, note }: { accountId: string, accountType: "influencer" | "brand", action: "approve" | "reject", note?: string }) => {
      const res = await api("/admin/verify-profile", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ accountId, accountType, action, note }),
      });
      const json = await res.json() as any;
      if (!json.success) throw new Error(json.error || "Failed to verify profile");
      return { action };
    },
    onSuccess: (resData) => {
      showToast(`Profile ${resData.action === "approve" ? "approved ✓" : "rejected ✗"} successfully`);
      queryClient.invalidateQueries({ queryKey: ["admin-profiles"] });
    },
    onError: (err: any) => {
      showToast(err?.message || "Network error", "error");
    },
  });

  const updateProfileMutation = useMutation({
    mutationFn: async (payload: { accountId: string, accountType: "influencer" | "brand", updates: any }) => {
      const res = await api("/admin/update-profile", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json() as any;
      if (!json.success) throw new Error(json.error || "Failed to update profile");
      return json.data;
    },
    onSuccess: () => {
      showToast("Profile updated successfully", "success");
      queryClient.invalidateQueries({ queryKey: ["admin-profiles"] });
    },
    onError: (err: any) => {
      showToast(err?.message || "Network error", "error");
    },
  });

  const creditMutation = useMutation({
    mutationFn: async (payload: { accountId: string, accountType: "influencer" | "brand", coins: number, note?: string }) => {
      const res = await api("/admin/wallet-credit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json() as any;
      if (!json.success) throw new Error(json.error || json.message || "Failed to add wallet balance");
      return json.data as { coins: number; balance: number };
    },
    onSuccess: (resData) => {
      showToast(`₹${(resData.coins / 100).toLocaleString("en-IN")} added · new balance ₹${(resData.balance / 100).toLocaleString("en-IN")}`);
      queryClient.invalidateQueries({ queryKey: ["admin-profiles"] });
      queryClient.invalidateQueries({ queryKey: ["admin-wallet-tx"] });
    },
    onError: (err: any) => {
      showToast(err?.message || "Network error", "error");
    },
  });

  const handleCredit = async (accountId: string, accountType: "influencer" | "brand", coins: number, note?: string) => {
    await creditMutation.mutateAsync({ accountId, accountType, coins, note });
  };

  const handleVerify = (accountId: string, accountType: "influencer" | "brand", action: "approve" | "reject", note?: string) => {
    verifyMutation.mutate({ accountId, accountType, action, note });
  };

  const handleEdit = (account: any, type: "influencer" | "brand") => {
    setSelectedAccount(account);
    setSelectedAccountType(type);
    setIsEditModalOpen(true);
  };

  const handleSaveProfile = async (updates: any) => {
    if (!selectedAccount || !selectedAccountType) return;
    await updateProfileMutation.mutateAsync({
      accountId: selectedAccount.id,
      accountType: selectedAccountType,
      updates
    });
  };

  if (user?.role !== "admin") {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <p className="text-primary/40">Admin access required.</p>
      </div>
    );
  }

  const query = search.trim().toLowerCase();
  const matches = (...fields: unknown[]) =>
    !query || fields.some((f) => typeof f === "string" && f.toLowerCase().includes(query));
  const influencerList = (data?.influencerAccounts || []).filter((a: any) =>
    matches(a.instagramHandle, a.fullName, a.ownerName, a.ownerEmail)
  );
  const brandList = (data?.brandAccounts || []).filter((a: any) =>
    matches(a.companyName, a.ownerName, a.ownerEmail)
  );

  // Page through the active tab's list. Clamp, so approving the last card on the
  // final page lands on the page before rather than an empty one.
  const activeList = activeTab === "influencer" ? influencerList : brandList;
  const pageCount = Math.max(1, Math.ceil(activeList.length / PAGE_SIZE));
  const currentPage = Math.min(page, pageCount);
  const pageItems = activeList.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);
  const goToPage = (next: number) => {
    setPage(next);
    window.scrollTo?.({ top: 0, behavior: "smooth" });
    document.querySelector("main")?.scrollTo({ top: 0, behavior: "smooth" });
  };

  const tabs = [
    { id: "influencer" as const, label: `Influencers`, count: influencerList.length },
    { id: "brand" as const, label: `Brands`, count: brandList.length },
  ];

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-10">
      {/* Toast */}
      {toast && (
        <div className={`fixed top-6 right-6 z-50 px-5 py-3 rounded-2xl text-sm font-bold shadow-2xl border transition-all ${toast.type === "success" ? "bg-primary text-primary-foreground border-primary" : "bg-destructive text-destructive-foreground border-destructive"}`}>
          {toast.msg}
        </div>
      )}

      {/* Header: title, and which queue is showing */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-extrabold text-foreground">Profile Verification Queue</h1>
          <p className="text-muted-foreground text-sm mt-1">Review and verify submitted influencer & brand sub-accounts</p>
        </div>
        <div role="tablist" aria-label="Status" className="flex gap-1 p-1 bg-primary/5 border border-primary/10 rounded-xl w-fit shrink-0">
          {(["pending", "verified", "rejected"] as const).map((s) => (
            <button
              key={s}
              role="tab"
              aria-selected={filterStatus === s}
              onClick={() => { setFilterStatus(s); setPage(1); }}
              className={`px-3.5 py-1.5 rounded-lg text-xs font-bold capitalize transition-colors cursor-pointer ${filterStatus === s ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
            >
              {s}
            </button>
          ))}
        </div>
      </div>

      {/* Summary: one strip, three cells */}
      {data?.counts && (
        <div className="grid grid-cols-3 divide-x divide-primary/10 bg-primary/5 border border-primary/10 rounded-2xl">
          {[
            { label: `Total ${filterStatus}`, val: data.counts.total },
            { label: "Influencer accounts", val: data.counts.influencer },
            { label: "Brand accounts", val: data.counts.brand },
          ].map((m) => (
            <div key={m.label} className="px-5 py-4">
              <p className="text-[11px] uppercase font-semibold text-muted-foreground tracking-wider truncate">{m.label}</p>
              <p className="text-2xl font-black text-foreground mt-1 tabular-nums">{m.val}</p>
            </div>
          ))}
        </div>
      )}

      {/* Toolbar: account type on the left, search on the right */}
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div role="tablist" aria-label="Account type" className="flex gap-1 p-1 bg-primary/5 border border-primary/10 rounded-xl w-full md:w-fit">
          {tabs.map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={activeTab === t.id}
              onClick={() => { setActiveTab(t.id); setPage(1); }}
              className={`flex-1 md:flex-none px-4 py-2 rounded-lg text-sm font-bold transition-colors cursor-pointer flex items-center justify-center gap-2 ${activeTab === t.id ? "bg-primary text-primary-foreground shadow-sm" : "text-muted-foreground hover:text-foreground"}`}
            >
              {t.label}
              <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-black tabular-nums ${activeTab === t.id ? "bg-primary-foreground/20 text-primary-foreground" : "bg-primary/10 text-muted-foreground"}`}>{t.count}</span>
            </button>
          ))}
        </div>

        <div className="relative w-full md:max-w-sm">
          <svg className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z" />
          </svg>
          <input
            type="search"
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            placeholder="Search by name or email…"
            aria-label="Search profiles"
            className="w-full pl-10 pr-4 py-2.5 text-sm bg-background border border-primary/20 rounded-xl text-foreground placeholder:text-muted-foreground outline-none focus:border-primary/50"
          />
        </div>
      </div>

      {/* List */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      ) : (
        <div className="space-y-4">
          {activeTab === "influencer" ? (
            influencerList.length === 0 ? (
              <div className="text-center py-16 text-primary/40 border border-dashed border-primary/20 rounded-2xl">
                {query ? `No ${filterStatus} influencer accounts match "${search.trim()}".` : `No ${filterStatus} influencer accounts found.`}
              </div>
            ) : (
              pageItems.map((acc: any) => (
                <InfluencerAccountCard key={acc.id} account={acc} onVerify={handleVerify} onEdit={handleEdit} onCredit={handleCredit} />
              ))
            )
          ) : (
            brandList.length === 0 ? (
              <div className="text-center py-16 text-primary/40 border border-dashed border-primary/20 rounded-2xl">
                {query ? `No ${filterStatus} brand accounts match "${search.trim()}".` : `No ${filterStatus} brand accounts found.`}
              </div>
            ) : (
              pageItems.map((acc: any) => (
                <BrandAccountCard key={acc.id} account={acc} onVerify={handleVerify} onEdit={handleEdit} onCredit={handleCredit} />
              ))
            )
          )}
          <Pagination page={currentPage} pageSize={PAGE_SIZE} total={activeList.length} onPageChange={goToPage} />
        </div>
      )}

      {/* Edit Modal */}
      <EditAccountModal
        open={isEditModalOpen}
        onOpenChange={setIsEditModalOpen}
        account={selectedAccount}
        accountType={selectedAccountType}
        onSave={handleSaveProfile}
      />
    </div>
  );
}
