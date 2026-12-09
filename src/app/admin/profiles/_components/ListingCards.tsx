import { useState } from "react";
import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { StatusBadge } from "./StatusBadge";
import { api } from "@/lib/api-client";
import { ListingActions } from "./ListingActions";

/** Coins/paise to a rupee string, e.g. 180000 → "₹1,800". */
export const rupees = (coins?: number | null) => `₹${((coins ?? 0) / 100).toLocaleString("en-IN")}`;

export const fmtDate = (value?: string | number | null) => {
  if (!value) return "—";
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? String(value)
    : d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
};

function Thumb({ src, alt, fallback }: { src?: string | null; alt: string; fallback: string }) {
  return src ? (
    <img src={src} alt={alt} className="w-14 h-14 rounded-xl object-cover border border-primary/20 shrink-0" />
  ) : (
    <div className="w-14 h-14 rounded-xl bg-gradient-to-br from-primary/80 to-primary flex items-center justify-center text-primary-foreground text-lg font-black shrink-0">
      {fallback}
    </div>
  );
}

function BrandLine({ id, name }: { id?: string; name?: string }) {
  if (!name) return null;
  return id ? (
    <Link href={`/admin/profiles/brand/${id}`} className="text-xs font-semibold text-primary/90 hover:underline">
      {name}
    </Link>
  ) : (
    <span className="text-xs font-semibold text-primary/90">{name}</span>
  );
}

function Stat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <div>
      <span className="text-primary/60">{label}:</span>{" "}
      <span className="text-foreground font-semibold tabular-nums">{value}</span>
    </div>
  );
}

type PostLink = { label: string; url?: string | null };

/** One creator's submission: who, how far along, and links to each thing they sent. */
function SubmissionRow({ s, status, links }: { s: any; status: string; links: PostLink[] }) {
  const present = links.filter((l) => l.url);
  return (
    <div className="flex flex-col sm:flex-row sm:items-center gap-3 py-3 border-t border-primary/10 first:border-t-0">
      <div className="flex items-center gap-3 min-w-0 flex-1">
        <img src={s.avatar} alt="" className="w-8 h-8 rounded-full object-cover border border-primary/20 shrink-0" />
        <div className="min-w-0">
          <p className="text-xs font-bold text-foreground truncate">{s.name || s.instagramHandle}</p>
          <p className="text-[11px] text-primary/60 truncate">@{s.igHandle || s.instagramHandle}</p>
        </div>
        <span className="text-[10px] font-bold uppercase px-2 py-0.5 rounded-full bg-primary/10 text-primary/80 whitespace-nowrap">
          {status.replace(/_/g, " ")}
        </span>
      </div>
      <div className="flex flex-wrap gap-2">
        {present.length === 0 ? (
          <span className="text-[11px] text-primary/40 italic">Nothing posted yet</span>
        ) : (
          present.map((l) => (
            <a
              key={l.label}
              href={l.url!}
              target="_blank"
              rel="noreferrer"
              className="px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-[11px] font-bold hover:bg-primary/90 transition-colors"
            >
              {l.label} ↗
            </a>
          ))
        )}
      </div>
    </div>
  );
}

/** "View posts" toggle; fetches the creators' submissions the first time it opens. */
export function Submissions({ kind, id, count, defaultOpen = false }: { kind: "campaigns" | "arenas"; id: string; count: number; defaultOpen?: boolean }) {
  const [open, setOpen] = useState(defaultOpen);
  const { data, isLoading, error } = useQuery({
    queryKey: ["admin-submissions", kind, id],
    queryFn: async () => {
      const res = await api(`/admin/${kind}/${id}/submissions`);
      const json = await res.json() as any;
      if (!json.success) throw new Error(json.error || json.message || "Failed to load");
      return json.data as any[];
    },
    enabled: open,
  });

  return (
    <div className="pt-3 border-t border-primary/10">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="text-xs font-bold text-primary hover:underline cursor-pointer"
      >
        {open ? "Hide posts" : `View posts (${count})`}
      </button>
      {open && (
        <div className="mt-2">
          {isLoading ? (
            <p className="text-xs text-primary/50 py-2">Loading…</p>
          ) : error ? (
            <p className="text-xs text-destructive py-2">Couldn&apos;t load posts: {(error as Error).message}</p>
          ) : !data?.length ? (
            <p className="text-xs text-primary/50 py-2">No creators have joined yet.</p>
          ) : (
            data.map((s) =>
              kind === "campaigns" ? (
                <SubmissionRow
                  key={s.id}
                  s={s}
                  status={s.status === "accepted" ? s.collaborationStatus : s.status}
                  links={[
                    { label: "View post", url: s.postLink },
                    { label: "Video", url: s.videoUrl },
                    { label: "Script", url: s.scriptUrl },
                  ]}
                />
              ) : (
                <SubmissionRow
                  key={s.id}
                  s={s}
                  status={s.verificationStatus}
                  links={[
                    { label: "View post", url: s.postUrl },
                    { label: "Review", url: s.reviewLink },
                    { label: "Screenshot", url: s.submissionUrl },
                  ]}
                />
              )
            )
          )}
        </div>
      )}
    </div>
  );
}

function DetailsLink({ href, kind, item }: { href: string; kind: "campaign" | "arena"; item: any }) {
  return (
    <div className="pt-3 border-t border-primary/10 flex flex-wrap items-center justify-end gap-2">
      <ListingActions kind={kind} item={item} />
      <Link
        href={href}
        className="px-4 py-2 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold transition-colors"
      >
        View full details →
      </Link>
    </div>
  );
}

export function CampaignCard({ campaign: c }: { campaign: any }) {
  return (
    <div className="bg-primary/5 border border-primary/10 rounded-2xl p-5 space-y-4 hover:border-primary/30 transition-colors shadow-sm dark:shadow-none">
      <div className="flex items-start gap-3">
        <Thumb src={c.imageUrl || c.brandLogo} alt={c.title} fallback={c.title?.[0]?.toUpperCase() || "C"} />
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <Link href={`/admin/campaigns/${c.id}`} className="font-bold text-foreground text-sm hover:underline">{c.title}</Link>
            <StatusBadge status={c.status} />
          </div>
          <BrandLine id={c.brandProfileId} name={c.companyName} />
          <p className="text-[11px] text-primary/50 mt-0.5">Created {fmtDate(c.createdAt)}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
        <Stat label="Budget" value={rupees(c.budget)} />
        <Stat label="Creators" value={`${c.acceptedCount ?? 0} / ${c.numCreators ?? 0}`} />
        <Stat label="Applications" value={c.applicationCount ?? 0} />
        <Stat label="Type" value={<span className="capitalize">{c.campaignType || "—"}</span>} />
        <Stat label="Category" value={c.category || "—"} />
        <Stat label="Apply by" value={fmtDate(c.applicationDeadline)} />
        <Stat label="Runs" value={`${fmtDate(c.startDate)} – ${fmtDate(c.endDate)}`} />
        <Stat label="In escrow" value={rupees(c.escrowCoins)} />
      </div>

      <DetailsLink href={`/admin/campaigns/${c.id}`} kind="campaign" item={c} />
    </div>
  );
}

export const ARENA_TYPE: Record<string, string> = { reel_reach: "Reel reach", google_review: "Google review", engagement: "Engagement" };

export function ArenaCard({ arena: a }: { arena: any }) {
  return (
    <div className="bg-primary/5 border border-primary/10 rounded-2xl p-5 space-y-4 hover:border-primary/30 transition-colors shadow-sm dark:shadow-none">
      <div className="flex items-start gap-3">
        <Thumb src={a.bannerUrl || a.brandLogo} alt={a.title} fallback={a.title?.[0]?.toUpperCase() || "A"} />
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <Link href={`/admin/arenas/${a.id}`} className="font-bold text-foreground text-sm hover:underline">{a.title}</Link>
            <StatusBadge status={a.status} />
            {a.pendingReviewCount > 0 && (
              <span className="text-[10px] font-black uppercase px-2.5 py-0.5 rounded-full bg-primary text-primary-foreground">
                {a.pendingReviewCount} to verify
              </span>
            )}
          </div>
          <BrandLine id={a.brandProfileId} name={a.companyName} />
          <p className="text-[11px] text-primary/50 mt-0.5">Created {fmtDate(a.createdAt)}</p>
        </div>
      </div>

      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
        <Stat label="Type" value={ARENA_TYPE[a.arenaType] || a.arenaType} />
        <Stat label="Prize pool" value={rupees(a.totalBudgetCoins)} />
        <Stat label="Paid out" value={rupees(a.paidOutCoins)} />
        <Stat label="Entry fee" value={a.entryFeeCoins ? rupees(a.entryFeeCoins) : "Free"} />
        <Stat label="Participants" value={`${a.participantCount ?? 0} / ${a.maxParticipants ?? 0}`} />
        <Stat label="Category" value={a.category || "—"} />
        <Stat label="Runs" value={`${fmtDate(a.startDate)} – ${fmtDate(a.endDate)}`} />
        {a.businessName && <Stat label="Business" value={a.businessName} />}
      </div>

      <DetailsLink href={`/admin/arenas/${a.id}`} kind="arena" item={a} />
    </div>
  );
}
