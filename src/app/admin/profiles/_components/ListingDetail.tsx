"use client";

import Link from "next/link";
import { useQuery } from "@tanstack/react-query";
import { useAuth } from "../../../layout-shell";
import { StatusBadge } from "./StatusBadge";
import { Submissions, rupees, fmtDate, ARENA_TYPE } from "./ListingCards";
import { api } from "@/lib/api-client";
import { ListingActions } from "./ListingActions";

type Row = [label: string, value: React.ReactNode];

/** "brand_awareness" → "Brand awareness". */
const human = (v?: string | null) => (v ? v.replace(/[_-]+/g, " ").replace(/^\w/, (ch) => ch.toUpperCase()) : null);
/** Plain rupee amounts (not coins), e.g. cost per creator. */
const inr = (v?: number | null) => (v ? `₹${v.toLocaleString("en-IN")}` : null);
const empty = (v: React.ReactNode) => v === null || v === undefined || v === "";

function Section({ title, rows, children }: { title: string; rows?: Row[]; children?: React.ReactNode }) {
  const shown = (rows || []).filter(([, v]) => !empty(v));
  if (!shown.length && !children) return null;
  return (
    <section className="bg-primary/5 border border-primary/10 rounded-2xl p-5 space-y-4">
      <h2 className="text-xs uppercase font-bold tracking-wider text-muted-foreground">{title}</h2>
      {shown.length > 0 && (
        <dl className="grid grid-cols-2 md:grid-cols-3 gap-x-6 gap-y-3 text-sm">
          {shown.map(([label, value]) => (
            <div key={label} className="min-w-0">
              <dt className="text-[11px] text-primary/60">{label}</dt>
              <dd className="text-foreground font-semibold break-words">{value}</dd>
            </div>
          ))}
        </dl>
      )}
      {children}
    </section>
  );
}

function Prose({ label, text }: { label?: string; text?: string | null }) {
  if (!text?.trim()) return null;
  return (
    <div>
      {label && <p className="text-[11px] text-primary/60 mb-1">{label}</p>}
      <p className="text-sm text-foreground whitespace-pre-wrap leading-relaxed">{text}</p>
    </div>
  );
}

function ExtLink({ href, children }: { href: string; children?: React.ReactNode }) {
  return (
    <a href={href} target="_blank" rel="noreferrer" className="text-primary hover:underline break-all">
      {children || href}
    </a>
  );
}

/** Verification rules are stored as JSON: either a sentence or an object of rules. */
function Rules({ raw }: { raw?: string | null }) {
  if (!raw) return null;
  let value: unknown = raw;
  try { value = JSON.parse(raw); } catch { /* plain text */ }
  if (typeof value === "string") return <Prose label="Verification rules" text={value} />;
  if (value && typeof value === "object") {
    return (
      <div>
        <p className="text-[11px] text-primary/60 mb-1">Verification rules</p>
        <ul className="text-sm text-foreground list-disc pl-5 space-y-0.5">
          {Object.entries(value as Record<string, unknown>).map(([k, v]) => (
            <li key={k}><span className="font-semibold">{human(k)}:</span> {String(v)}</li>
          ))}
        </ul>
      </div>
    );
  }
  return null;
}

function Header({ item, image, backHref, backLabel, kind }: { item: any; image?: string | null; backHref: string; backLabel: string; kind: "campaign" | "arena" }) {
  return (
    <>
      <Link href={backHref} className="inline-block text-sm text-muted-foreground hover:text-foreground">← {backLabel}</Link>
      {image && (
        <img src={image} alt={item.title} className="w-full max-h-72 object-cover rounded-2xl border border-primary/10" />
      )}
      <div className="space-y-2">
        <div className="flex items-center gap-3 flex-wrap">
          <h1 className="text-2xl font-extrabold text-foreground">{item.title}</h1>
          <StatusBadge status={item.status} />
        </div>
        <div className="flex items-center gap-2 text-sm">
          {item.brandLogo && <img src={item.brandLogo} alt="" className="w-6 h-6 rounded-md object-cover border border-primary/20" />}
          <Link href={`/admin/profiles/brand/${item.brandProfileId}`} className="font-semibold text-primary hover:underline">
            {item.companyName}
          </Link>
          <span className="text-muted-foreground">· Created {fmtDate(item.createdAt)}</span>
        </div>
        <div className="flex gap-2 pt-1">
          <ListingActions kind={kind} item={item} redirectAfterDelete />
        </div>
      </div>
      <Prose text={item.description} />
    </>
  );
}

function CampaignDetail({ c }: { c: any }) {
  const links: string[] = (c.referenceLinks || "").split(",").map((s: string) => s.trim()).filter(Boolean);
  return (
    <>
      <Header item={c} image={c.imageUrl} backHref="/admin/campaigns" backLabel="All campaigns" kind="campaign" />

      <Section title="Overview" rows={[
        ["Type", human(c.campaignType)],
        ["Category", c.category],
        ["Objective", human(c.objective)],
        ["Payment", human(c.paymentType)],
        ["Brand name shown", c.brandName],
      ]} />

      <Section title="Budget & creators" rows={[
        ["Budget", rupees(c.budget)],
        ["In escrow", rupees(c.escrowCoins)],
        ["Platform fee", rupees(c.platformFeeCoins)],
        ["Cost per creator", inr(c.costPerCreator)],
        ["Creators wanted", c.numCreators],
        ["Accepted", c.acceptedCount],
        ["Applications", c.applicationCount],
        ["Reels per creator", c.reelCount || null],
        ["Stories per creator", c.storyCount || null],
      ]} />

      <Section title="Audience" rows={[
        ["Location", c.location],
        ["Gender", human(c.gender)],
        ["Age range", c.ageRange],
        ["Creator size", c.creatorSize],
        ["Language", c.targetLanguage],
      ]} />

      <Section title="Content brief" rows={[
        ["Brand tone", c.brandTone],
        ["Hashtags", c.hashtags],
        ["Must mention", c.mustMention],
      ]}>
        {links.length > 0 && (
          <div>
            <p className="text-[11px] text-primary/60 mb-1">Reference links</p>
            <ul className="text-sm space-y-1">{links.map((l) => <li key={l}><ExtLink href={l} /></li>)}</ul>
          </div>
        )}
        {c.audioInstructionUrl && (
          <div>
            <p className="text-[11px] text-primary/60 mb-1">Audio instructions</p>
            <audio controls src={c.audioInstructionUrl} className="w-full max-w-md" />
          </div>
        )}
      </Section>

      {(c.prodName || c.prodDescription || c.prodUrl) && (
        <Section title="Product" rows={[
          ["Name", c.prodName],
          ["Value", inr(c.prodValue)],
          ["SKU", c.prodSku],
          ["Shipping", human(c.prodShipping)],
          ["Link", c.prodUrl ? <ExtLink href={c.prodUrl} /> : null],
        ]}>
          <Prose label="Description" text={c.prodDescription} />
        </Section>
      )}

      <Section title="Timeline" rows={[
        ["Apply by", c.applicationDeadline ? fmtDate(c.applicationDeadline) : null],
        ["Starts", c.startDate ? fmtDate(c.startDate) : null],
        ["Ends", c.endDate ? fmtDate(c.endDate) : null],
      ]} />

      <section className="bg-primary/5 border border-primary/10 rounded-2xl p-5">
        <h2 className="text-xs uppercase font-bold tracking-wider text-muted-foreground mb-1">Creators & posts</h2>
        <Submissions kind="campaigns" id={c.id} count={c.applicationCount ?? 0} defaultOpen />
      </section>
    </>
  );
}

function ArenaDetail({ a }: { a: any }) {
  const isReview = a.arenaType === "google_review";
  return (
    <>
      <Header item={a} image={a.bannerUrl} backHref="/admin/arenas" backLabel="All arenas" kind="arena" />

      <Section title="Overview" rows={[
        ["Type", ARENA_TYPE[a.arenaType] || human(a.arenaType)],
        ["Category", a.category],
        ["Business", a.businessName],
        ["Google Maps", a.googleMapsLink ? <ExtLink href={a.googleMapsLink}>Open listing ↗</ExtLink> : null],
      ]} />

      <Section title="Prize pool & rewards" rows={[
        ["Prize pool", rupees(a.totalBudgetCoins)],
        ["Paid out", rupees(a.paidOutCoins)],
        ["Remaining", rupees((a.totalBudgetCoins ?? 0) - (a.paidOutCoins ?? 0))],
        ["Entry fee", a.entryFeeCoins ? rupees(a.entryFeeCoins) : "Free"],
        ["Reward per review", isReview ? rupees(a.rewardPerReview) : null],
      ]} />

      <Section title="Participation" rows={[
        ["Participants", `${a.participantCount ?? 0} / ${a.maxParticipants ?? 0}`],
        ["Approved entries", a.approvedCount ?? 0],
      ]} />

      <Section title="Timeline" rows={[
        ["Starts", fmtDate(a.startDate)],
        ["Ends", fmtDate(a.endDate)],
        ["Last updated", fmtDate(a.updatedAt)],
      ]} />

      {(a.reviewGuidelines || a.verificationRules) && (
        <Section title="Guidelines">
          <Prose label="What creators should do" text={a.reviewGuidelines} />
          <Rules raw={a.verificationRules} />
        </Section>
      )}

      <section className="bg-primary/5 border border-primary/10 rounded-2xl p-5">
        <h2 className="text-xs uppercase font-bold tracking-wider text-muted-foreground mb-1">Creators & posts</h2>
        <Submissions kind="arenas" id={a.id} count={a.participantCount ?? 0} defaultOpen />
      </section>
    </>
  );
}

/** Full preview of one campaign or arena for admins. */
export function ListingDetail({ kind, id }: { kind: "campaign" | "arena"; id: string }) {
  const { user } = useAuth();
  const path = kind === "campaign" ? "campaigns" : "arenas";
  const { data, isLoading, error } = useQuery({
    queryKey: ["admin-listing-detail", kind, id],
    queryFn: async () => {
      const res = await api(`/admin/${path}/${id}`);
      const json = await res.json() as any;
      if (!json.success) throw new Error(json.error || json.message || "Failed to load");
      return json.data;
    },
    enabled: user?.role === "admin" && !!id,
  });

  if (user?.role !== "admin") {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <p className="text-primary/40">Admin access required.</p>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto space-y-6 pb-10">
      {isLoading ? (
        <div className="flex items-center justify-center py-20">
          <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-primary" />
        </div>
      ) : error || !data ? (
        <div className="space-y-4">
          <Link href={`/admin/${path}`} className="inline-block text-sm text-muted-foreground hover:text-foreground">← All {path}</Link>
          <div className="text-center py-16 text-primary/60 border border-dashed border-primary/20 rounded-2xl">
            Couldn&apos;t load this {kind}: {(error as Error | null)?.message || "not found"}
          </div>
        </div>
      ) : kind === "campaign" ? (
        <CampaignDetail c={data} />
      ) : (
        <ArenaDetail a={data} />
      )}
    </div>
  );
}
