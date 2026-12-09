import Link from "next/link";
import { StatusBadge } from "./StatusBadge";

/** Coins/paise to a rupee string, e.g. 180000 → "₹1,800". */
const rupees = (coins?: number | null) => `₹${((coins ?? 0) / 100).toLocaleString("en-IN")}`;

const fmtDate = (value?: string | number | null) => {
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

export function CampaignCard({ campaign: c }: { campaign: any }) {
  return (
    <div className="bg-primary/5 border border-primary/10 rounded-2xl p-5 space-y-4 hover:border-primary/30 transition-colors shadow-sm dark:shadow-none">
      <div className="flex items-start gap-3">
        <Thumb src={c.imageUrl || c.brandLogo} alt={c.title} fallback={c.title?.[0]?.toUpperCase() || "C"} />
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="font-bold text-foreground text-sm">{c.title}</p>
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
    </div>
  );
}

const ARENA_TYPE: Record<string, string> = { reel_reach: "Reel reach", google_review: "Google review", engagement: "Engagement" };

export function ArenaCard({ arena: a }: { arena: any }) {
  return (
    <div className="bg-primary/5 border border-primary/10 rounded-2xl p-5 space-y-4 hover:border-primary/30 transition-colors shadow-sm dark:shadow-none">
      <div className="flex items-start gap-3">
        <Thumb src={a.bannerUrl || a.brandLogo} alt={a.title} fallback={a.title?.[0]?.toUpperCase() || "A"} />
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="font-bold text-foreground text-sm">{a.title}</p>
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
    </div>
  );
}
