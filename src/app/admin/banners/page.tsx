"use client";

import React, { useState } from "react";
import { useAuth } from "../../layout-shell";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  Search,
  Plus,
  Trash2,
  Edit,
  Loader2,
  Sparkles,
  AlertCircle,
  ArrowUp,
  ArrowDown,
  ArrowRight,
  GalleryHorizontal,
} from "lucide-react";
import { Skeleton } from "@/components/ui/skeleton";
import { api } from "@/lib/api-client";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { GlassPurpleButton } from "@/components/ui/glass-purple-button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Card, CardContent, CardFooter } from "@/components/ui/card";
import { ImageUploadField } from "../campaign-images/_components/ImageUploadField";

type BannerType = "image" | "color" | "gradient" | "mixed";

interface Banner {
  id: string;
  position: string;
  bannerType: BannerType;
  title: string | null;
  subtitle: string | null;
  imageUrl: string | null;
  link: string | null;
  ctaLabel: string | null;
  bgColor: string | null;
  gradientColors: string[] | null;
  textColor: string;
  displayOrder: number;
  isActive: boolean;
  startDate: string | null;
  endDate: string | null;
  createdAt: string;
  updatedAt: string;
}

/** The app's home hero carousel shows `home_top` banners as slides. */
const HERO_POSITION = "home_top";

const POSITIONS = [
  { value: HERO_POSITION, label: "Home Hero Carousel" },
  { value: "marketplace_top", label: "Marketplace Top" },
  { value: "profile_top", label: "Profile Settings Top" },
];

/**
 * Artwork bundled in the mobile app. A banner whose image is `builtin:<key>` uses it (with
 * its animated accents); the previews here are small copies in /public/home-hero.
 */
const BUILT_IN_ART = [
  { key: "creator-quest", label: "Creator Quest (trophy & coins)" },
  { key: "brand-deals", label: "Brand deals (creators with phones)" },
  { key: "automation", label: "Instagram automation (chat bubbles)" },
  { key: "arena", label: "Arena (challenge)" },
  { key: "wallet", label: "Wallet (coins)" },
];

/** Soft slide backgrounds the built-in slides use. */
const HERO_SWATCHES = ["#fff0c4", "#ffe4d2", "#ffdcea", "#e7e1ff", "#d5f3e4", "#dbeeff", "#f9dcff", "#ffe9c9"];

const HERO_LINKS = [
  { value: "/(tabs)/marketplace", label: "Marketplace (brand deals)" },
  { value: "/(tabs)/arena", label: "Arena" },
  { value: "/instagram-automation", label: "Instagram automation" },
  { value: "/profile/wallet", label: "Wallet" },
  { value: "https://www.richyreach.com/creator-quest", label: "Creator Quest page (web)" },
];

const builtInKey = (url: string | null | undefined) =>
  url && url.startsWith("builtin:") ? url.slice("builtin:".length) : null;

/** A displayable URL for a banner image, mapping `builtin:<key>` to its preview copy. */
const previewSrc = (url: string | null | undefined) => {
  const key = builtInKey(url);
  if (key) return `/home-hero/${key}.webp`;
  return url || null;
};

const isHex = (v: string | null | undefined): v is string => !!v && /^#([0-9a-f]{3}|[0-9a-f]{6})$/i.test(v.trim());

/** The button label the app shows when a slide has no CTA label of its own. */
function defaultCta(link: string | null | undefined) {
  if (!link) return "Explore";
  if (link.includes("marketplace")) return "Find Brand Deals";
  if (link.includes("arena")) return "Join the Arena";
  if (link.includes("wallet")) return "Open Wallet";
  if (link.includes("automation")) return "Set Up Automation";
  if (link.includes("referral")) return "Invite & Earn";
  if (link.includes("creator-quest")) return "Join the Contest";
  return "Explore";
}

/** "Find Paid *Brand* Deals" with the starred word in the accent colour, as in the app. */
function HighlightedTitle({ title }: { title: string }) {
  return (
    <>
      {title
        .split(/(\*[^*]+\*)/g)
        .filter(Boolean)
        .map((part, i) =>
          part.startsWith("*") && part.endsWith("*") ? (
            <span key={i} style={{ color: "#8a3a4a" }}>
              {part.slice(1, -1)}
            </span>
          ) : (
            <React.Fragment key={i}>{part}</React.Fragment>
          )
        )}
    </>
  );
}

/** A small likeness of the app's hero slide: copy and button on the left, art on the right. */
function HeroSlidePreview({
  title,
  subtitle,
  ctaLabel,
  link,
  imageUrl,
  bgColor,
  className = "",
}: {
  title: string;
  subtitle: string;
  ctaLabel: string;
  link: string;
  imageUrl: string | null;
  bgColor: string;
  className?: string;
}) {
  const src = previewSrc(imageUrl);
  return (
    <div
      className={`relative overflow-hidden flex items-end ${className}`}
      style={{ backgroundColor: isHex(bgColor) ? bgColor : "#fff0c4", aspectRatio: "100 / 64" }}
    >
      {src && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={src}
          alt=""
          className="absolute right-0 bottom-[2%] h-[96%] w-[54%] object-contain object-right-bottom"
          style={{
            maskImage: "linear-gradient(to right, transparent, black 30%)",
            WebkitMaskImage: "linear-gradient(to right, transparent, black 30%)",
          }}
        />
      )}
      <div className="relative w-[56%] pl-[5%] pb-[4%] space-y-1.5">
        <p className="font-black leading-tight text-[#2a0207] text-base line-clamp-3">
          {title ? <HighlightedTitle title={title} /> : <span className="opacity-40">Slide title</span>}
        </p>
        {subtitle && <p className="text-[10px] leading-snug text-[#2a0207]/60 line-clamp-3">{subtitle}</p>}
        <span className="inline-flex items-center gap-1 rounded-full bg-[#2a0207] text-white text-[10px] font-bold px-2.5 py-1">
          {ctaLabel.trim() || defaultCta(link)} <ArrowRight className="w-3 h-3" />
        </span>
      </div>
    </div>
  );
}

interface FormState {
  position: string;
  bannerType: BannerType;
  title: string;
  subtitle: string;
  link: string;
  ctaLabel: string;
  bgColor: string;
  textColor: string;
  gradientColorsText: string;
  displayOrder: number;
  isActive: boolean;
  startDate: string;
  endDate: string;
  imageFile: File | null;
  imageUrl: string;
}

const emptyForm = (position = HERO_POSITION, displayOrder = 0): FormState => ({
  position,
  bannerType: position === HERO_POSITION ? "color" : "mixed",
  title: "",
  subtitle: "",
  link: "",
  ctaLabel: "",
  bgColor: position === HERO_POSITION ? HERO_SWATCHES[5] : "",
  textColor: "#ffffff",
  gradientColorsText: "",
  displayOrder,
  isActive: true,
  startDate: "",
  endDate: "",
  imageFile: null,
  imageUrl: "",
});

const formFromBanner = (b: Banner): FormState => ({
  position: b.position,
  bannerType: b.bannerType,
  title: b.title || "",
  subtitle: b.subtitle || "",
  link: b.link || "",
  ctaLabel: b.ctaLabel || "",
  bgColor: b.bgColor || "",
  textColor: b.textColor || "#ffffff",
  gradientColorsText: b.gradientColors ? b.gradientColors.join(", ") : "",
  displayOrder: b.displayOrder,
  isActive: b.isActive,
  startDate: b.startDate ? toLocalInput(b.startDate) : "",
  endDate: b.endDate ? toLocalInput(b.endDate) : "",
  imageFile: null,
  imageUrl: b.imageUrl || "",
});

/** An ISO time as a datetime-local value in the admin's own timezone. */
function toLocalInput(iso: string) {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

function toFormData(f: FormState) {
  const formData = new FormData();
  formData.append("position", f.position.trim());
  formData.append("bannerType", f.bannerType);
  if (f.title.trim()) formData.append("title", f.title.trim());
  if (f.subtitle.trim()) formData.append("subtitle", f.subtitle.trim());
  if (f.link.trim()) formData.append("link", f.link.trim());
  if (f.ctaLabel.trim()) formData.append("ctaLabel", f.ctaLabel.trim());
  if (f.bgColor.trim()) formData.append("bgColor", f.bgColor.trim());
  formData.append("textColor", f.textColor.trim());
  formData.append("displayOrder", String(f.displayOrder));
  formData.append("isActive", String(f.isActive));
  if (f.startDate) formData.append("startDate", new Date(f.startDate).toISOString());
  if (f.endDate) formData.append("endDate", new Date(f.endDate).toISOString());
  const colors = f.gradientColorsText.split(",").map((c) => c.trim()).filter(Boolean);
  formData.append("gradientColors", JSON.stringify(colors));
  if (f.imageFile) formData.append("image", f.imageFile);
  if (f.imageUrl.trim()) formData.append("imageUrl", f.imageUrl.trim());
  return formData;
}

/** The whole banner as a JSON update body, for quick changes (order, on/off) from the list. */
function toJsonBody(b: Banner, changes: Partial<Banner>) {
  const next = { ...b, ...changes };
  return {
    position: next.position,
    bannerType: next.bannerType,
    title: next.title,
    subtitle: next.subtitle,
    imageUrl: next.imageUrl,
    link: next.link,
    ctaLabel: next.ctaLabel,
    bgColor: next.bgColor,
    gradientColors: next.gradientColors,
    textColor: next.textColor,
    displayOrder: next.displayOrder,
    isActive: next.isActive,
    startDate: next.startDate ? new Date(next.startDate).toISOString() : null,
    endDate: next.endDate ? new Date(next.endDate).toISOString() : null,
  };
}

const labelCls = "text-xs font-bold uppercase tracking-wider text-slate-500 dark:text-slate-400";

/** The add / edit form fields, shared by both dialogs. */
function BannerFields({ form, set, idPrefix }: { form: FormState; set: (patch: Partial<FormState>) => void; idPrefix: string }) {
  const isHero = form.position === HERO_POSITION;
  const art = builtInKey(form.imageUrl);
  const heroMissing = isHero && (!form.title.trim() || (!form.imageUrl.trim() && !form.imageFile));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label className={labelCls}>Position / Location *</Label>
          <Select
            value={form.position}
            onValueChange={(val) => {
              if (!val) return;
              set(val === HERO_POSITION && form.bannerType !== "color" ? { position: val, bannerType: "color" } : { position: val });
            }}
          >
            <SelectTrigger className="w-full h-8 text-sm">
              <SelectValue placeholder="Select position" />
            </SelectTrigger>
            <SelectContent>
              {POSITIONS.map((p) => (
                <SelectItem key={p.value} value={p.value}>
                  {p.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {!isHero && (
          <div className="space-y-1.5">
            <Label className={labelCls}>Banner Type *</Label>
            <Select value={form.bannerType} onValueChange={(val) => set({ bannerType: val as BannerType })}>
              <SelectTrigger className="w-full h-8 text-sm">
                <SelectValue placeholder="Select type" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="mixed">Mixed (Bg Image & Text Overlay)</SelectItem>
                <SelectItem value="image">Image Only (Bg Image)</SelectItem>
                <SelectItem value="color">Solid Background Color</SelectItem>
                <SelectItem value="gradient">Linear Gradient Colors</SelectItem>
              </SelectContent>
            </Select>
          </div>
        )}
      </div>

      {isHero && (
        <div className="rounded-2xl border border-slate-200 dark:border-slate-800 p-3 space-y-2 bg-slate-50/60 dark:bg-slate-950/20">
          <p className={labelCls}>Live preview</p>
          <HeroSlidePreview
            title={form.title}
            subtitle={form.subtitle}
            ctaLabel={form.ctaLabel}
            link={form.link}
            imageUrl={form.imageFile ? null : form.imageUrl}
            bgColor={form.bgColor}
            className="rounded-xl max-w-sm"
          />
          {form.imageFile && <p className="text-[11px] text-slate-500">The uploaded image shows in the app once saved.</p>}
          {heroMissing && (
            <p className="text-[11px] text-amber-600">A carousel slide needs a title and an image, or the app skips it.</p>
          )}
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor={`${idPrefix}-title`} className={labelCls}>
            {isHero ? "Headline *" : "Banner Title"}
          </Label>
          <Input
            id={`${idPrefix}-title`}
            placeholder={isHero ? "e.g. Find Paid *Brand* Collaborations" : "e.g. Unlock Pro Features"}
            value={form.title}
            onChange={(e) => set({ title: e.target.value })}
          />
          {isHero && <p className="text-[11px] text-slate-500">Wrap a word in *asterisks* to colour it.</p>}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor={`${idPrefix}-subtitle`} className={labelCls}>
            {isHero ? "Subtitle" : "Banner Subtitle"}
          </Label>
          <Input
            id={`${idPrefix}-subtitle`}
            placeholder="e.g. Save 60% off today!"
            value={form.subtitle}
            onChange={(e) => set({ subtitle: e.target.value })}
          />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor={`${idPrefix}-link`} className={labelCls}>
            Navigation Path / Link URL
          </Label>
          <Input
            id={`${idPrefix}-link`}
            placeholder="e.g. /(tabs)/marketplace"
            value={form.link}
            onChange={(e) => set({ link: e.target.value })}
          />
          {isHero && (
            <div className="flex flex-wrap gap-1 pt-0.5">
              {HERO_LINKS.map((l) => (
                <button
                  key={l.value}
                  type="button"
                  onClick={() => set({ link: l.value })}
                  className={`text-[10px] px-2 py-0.5 rounded-full border cursor-pointer ${form.link === l.value ? "border-primary text-primary bg-primary/5" : "border-slate-200 dark:border-slate-700 text-slate-500 hover:border-primary/50"}`}
                >
                  {l.label}
                </button>
              ))}
            </div>
          )}
        </div>

        {isHero ? (
          <div className="space-y-1.5">
            <Label htmlFor={`${idPrefix}-cta`} className={labelCls}>
              Button Label
            </Label>
            <Input
              id={`${idPrefix}-cta`}
              placeholder={`Default: ${defaultCta(form.link)}`}
              maxLength={40}
              value={form.ctaLabel}
              onChange={(e) => set({ ctaLabel: e.target.value })}
            />
          </div>
        ) : (
          <div className="space-y-1.5">
            <Label htmlFor={`${idPrefix}-textColor`} className={labelCls}>
              Text Hex Color
            </Label>
            <Input
              id={`${idPrefix}-textColor`}
              placeholder="e.g. #ffffff"
              value={form.textColor}
              onChange={(e) => set({ textColor: e.target.value })}
            />
          </div>
        )}
      </div>

      {(isHero || form.bannerType === "color") && (
        <div className="space-y-1.5">
          <Label htmlFor={`${idPrefix}-bgColor`} className={labelCls}>
            {isHero ? "Slide Background" : "Background Color (Hex code)"}
          </Label>
          <div className="flex items-center gap-2">
            <input
              type="color"
              aria-label="Pick background colour"
              value={isHex(form.bgColor) && form.bgColor.length === 7 ? form.bgColor : "#ffffff"}
              onChange={(e) => set({ bgColor: e.target.value })}
              className="h-8 w-10 rounded-md border border-slate-200 dark:border-slate-700 cursor-pointer bg-transparent"
            />
            <Input
              id={`${idPrefix}-bgColor`}
              placeholder="e.g. #fff0c4"
              value={form.bgColor}
              onChange={(e) => set({ bgColor: e.target.value })}
              className="max-w-[140px]"
            />
            {isHero &&
              HERO_SWATCHES.map((c) => (
                <button
                  key={c}
                  type="button"
                  title={c}
                  onClick={() => set({ bgColor: c })}
                  className={`h-6 w-6 rounded-full border cursor-pointer ${form.bgColor.toLowerCase() === c ? "ring-2 ring-primary ring-offset-1" : "border-slate-300"}`}
                  style={{ backgroundColor: c }}
                />
              ))}
          </div>
        </div>
      )}

      {!isHero && form.bannerType === "gradient" && (
        <div className="space-y-1.5">
          <Label htmlFor={`${idPrefix}-gradient`} className={labelCls}>
            Gradient Hex Colors (Comma separated)
          </Label>
          <Input
            id={`${idPrefix}-gradient`}
            placeholder="e.g. #2a0207, #7e1523"
            value={form.gradientColorsText}
            onChange={(e) => set({ gradientColorsText: e.target.value })}
          />
        </div>
      )}

      {isHero && (
        <div className="space-y-1.5">
          <Label className={labelCls}>Artwork</Label>
          <div className="grid grid-cols-3 sm:grid-cols-6 gap-2">
            {BUILT_IN_ART.map((a) => (
              <button
                key={a.key}
                type="button"
                title={a.label}
                onClick={() => set({ imageUrl: `builtin:${a.key}`, imageFile: null })}
                className={`rounded-xl border p-1 cursor-pointer bg-white dark:bg-slate-900 ${art === a.key && !form.imageFile ? "border-primary ring-2 ring-primary/30" : "border-slate-200 dark:border-slate-700 hover:border-primary/50"}`}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/home-hero/${a.key}.webp`} alt={a.label} className="h-14 w-full object-contain" />
              </button>
            ))}
          </div>
          <p className="text-[11px] text-slate-500">
            Pick app artwork (it keeps its animated sparkles), or upload a cut-out PNG below. Art sits on the right of the slide and fades into the background.
          </p>
        </div>
      )}

      {(isHero || form.bannerType === "image" || form.bannerType === "mixed") && (
        <ImageUploadField
          file={form.imageFile}
          url={art ? "" : form.imageUrl}
          onFileChange={(file) => set({ imageFile: file })}
          onUrlChange={(url) => set({ imageUrl: url })}
          fileLabel={isHero ? "Upload Artwork" : "Banner Image File (Local Upload)"}
          urlLabel={isHero ? "Or Artwork URL" : "Banner Image URL"}
          urlPlaceholder="https://example.com/banner-bg.jpg"
        />
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor={`${idPrefix}-order`} className={labelCls}>
            Display Sorting Order
          </Label>
          <Input
            id={`${idPrefix}-order`}
            type="number"
            value={form.displayOrder}
            onChange={(e) => set({ displayOrder: parseInt(e.target.value) || 0 })}
          />
          <p className="text-[11px] text-slate-500">Lower shows first. You can also reorder with the arrows in the list.</p>
        </div>

        <div className="flex items-center gap-3 pt-5">
          <Switch id={`${idPrefix}-active`} checked={form.isActive} onCheckedChange={(v) => set({ isActive: v })} />
          <Label htmlFor={`${idPrefix}-active`} className="text-sm font-bold text-slate-700 dark:text-slate-300 select-none cursor-pointer">
            {isHero ? "Slide is live" : "Banner is active"}
          </Label>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-1.5">
          <Label htmlFor={`${idPrefix}-start`} className={labelCls}>
            Schedule Start (Optional)
          </Label>
          <Input id={`${idPrefix}-start`} type="datetime-local" value={form.startDate} onChange={(e) => set({ startDate: e.target.value })} />
        </div>
        <div className="space-y-1.5">
          <Label htmlFor={`${idPrefix}-end`} className={labelCls}>
            Schedule End (Optional)
          </Label>
          <Input id={`${idPrefix}-end`} type="datetime-local" value={form.endDate} onChange={(e) => set({ endDate: e.target.value })} />
        </div>
      </div>
    </div>
  );
}

/** Whether a banner is showing right now: active and inside its schedule. */
function liveState(b: Banner): "live" | "off" | "scheduled" | "ended" {
  if (!b.isActive) return "off";
  const now = Date.now();
  if (b.startDate && new Date(b.startDate).getTime() > now) return "scheduled";
  if (b.endDate && new Date(b.endDate).getTime() < now) return "ended";
  return "live";
}

const STATE_BADGE: Record<ReturnType<typeof liveState>, { label: string; cls: string }> = {
  live: { label: "Live", cls: "bg-emerald-500/20 text-emerald-700 dark:text-emerald-400 border border-emerald-500/30" },
  off: { label: "Off", cls: "bg-rose-500/20 text-rose-700 dark:text-rose-400 border border-rose-500/30" },
  scheduled: { label: "Scheduled", cls: "bg-amber-500/20 text-amber-700 dark:text-amber-400 border border-amber-500/30" },
  ended: { label: "Ended", cls: "bg-slate-500/20 text-slate-600 dark:text-slate-400 border border-slate-500/30" },
};

export default function AdminBannersPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();

  const [searchQuery, setSearchQuery] = useState("");
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Banner | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm());
  const set = (patch: Partial<FormState>) => setForm((f) => ({ ...f, ...patch }));

  // ── Query ──────────────────────────────────────────────────────────────────
  const { data: banners = [], isLoading, error } = useQuery<Banner[]>({
    queryKey: ["adminBanners"],
    queryFn: async () => {
      const res = await api(`/admin/banners`, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch promo banners");
      const json = await res.json();
      return json.success ? json.data : [];
    },
    enabled: user.role === "admin",
  });

  const errorMessage = async (res: Response, fallback: string) => {
    const json = (await res.json().catch(() => ({}))) as any;
    return json.error || json.message || fallback;
  };

  // ── Mutations ──────────────────────────────────────────────────────────────
  const createMutation = useMutation({
    mutationFn: async (formData: FormData) => {
      const res = await api(`/admin/banners`, { method: "POST", body: formData });
      if (!res.ok) throw new Error(await errorMessage(res, "Failed to create banner"));
      return res.json();
    },
    onSuccess: () => {
      toast.success("Banner created");
      queryClient.invalidateQueries({ queryKey: ["adminBanners"] });
      setIsAddOpen(false);
    },
    onError: (err: any) => toast.error(err.message || "Failed to create banner"),
  });

  const updateMutation = useMutation({
    mutationFn: async ({ id, formData }: { id: string; formData: FormData }) => {
      const res = await api(`/admin/banners/${id}`, { method: "PUT", body: formData });
      if (!res.ok) throw new Error(await errorMessage(res, "Failed to update banner"));
      return res.json();
    },
    onSuccess: () => {
      toast.success("Banner updated");
      queryClient.invalidateQueries({ queryKey: ["adminBanners"] });
      setEditTarget(null);
    },
    onError: (err: any) => toast.error(err.message || "Failed to update banner"),
  });

  /** Quick changes from the list (reorder, switch on/off): sends each banner whole, as JSON. */
  const quickMutation = useMutation({
    mutationFn: async (changes: { banner: Banner; patch: Partial<Banner> }[]) => {
      for (const { banner, patch } of changes) {
        const res = await api(`/admin/banners/${banner.id}`, {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(toJsonBody(banner, patch)),
        });
        if (!res.ok) throw new Error(await errorMessage(res, "Failed to update banner"));
      }
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: ["adminBanners"] }),
    onError: (err: any) => toast.error(err.message || "Failed to update banner"),
  });

  const deleteMutation = useMutation({
    mutationFn: async (id: string) => {
      const res = await api(`/admin/banners/${id}`, { method: "DELETE" });
      if (!res.ok) throw new Error(await errorMessage(res, "Failed to delete banner"));
      return res.json();
    },
    onSuccess: () => {
      toast.success("Banner deleted");
      queryClient.invalidateQueries({ queryKey: ["adminBanners"] });
    },
    onError: (err: any) => toast.error(err.message || "Failed to delete banner"),
  });

  // ── Handlers ───────────────────────────────────────────────────────────────
  const heroSlides = banners
    .filter((b) => b.position === HERO_POSITION)
    .sort((a, b) => a.displayOrder - b.displayOrder);
  const otherBanners = banners.filter((b) => b.position !== HERO_POSITION);

  const openAdd = (position: string) => {
    const sameSpot = banners.filter((b) => b.position === position);
    const nextOrder = sameSpot.length ? Math.max(...sameSpot.map((b) => b.displayOrder)) + 10 : 0;
    setForm(emptyForm(position, nextOrder));
    setIsAddOpen(true);
  };

  const openEdit = (banner: Banner) => {
    setForm(formFromBanner(banner));
    setEditTarget(banner);
  };

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.position.trim()) return toast.error("Position is required");
    createMutation.mutate(toFormData(form));
  };

  const handleUpdate = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editTarget) return;
    updateMutation.mutate({ id: editTarget.id, formData: toFormData(form) });
  };

  const handleDelete = (banner: Banner) => {
    const builtIn = builtInKey(banner.imageUrl);
    const message = builtIn
      ? "Delete this built-in slide? Switching it off keeps it for later. Delete it anyway?"
      : "Are you sure you want to delete this banner?";
    if (confirm(message)) deleteMutation.mutate(banner.id);
  };

  /** Swap a slide with its neighbour; renumbers the list in steps of 10 so orders stay distinct. */
  const moveSlide = (index: number, dir: -1 | 1) => {
    const target = index + dir;
    if (target < 0 || target >= heroSlides.length) return;
    const ordered = [...heroSlides];
    [ordered[index], ordered[target]] = [ordered[target], ordered[index]];
    const changes = ordered
      .map((banner, i) => ({ banner, patch: { displayOrder: (i + 1) * 10 } }))
      .filter(({ banner, patch }) => banner.displayOrder !== patch.displayOrder);
    quickMutation.mutate(changes);
  };

  // Auth guard
  if (user.role !== "admin") {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <p className="text-slate-500">Admin access required.</p>
      </div>
    );
  }

  const q = searchQuery.toLowerCase();
  const matches = (b: Banner) =>
    b.position.toLowerCase().includes(q) ||
    (b.title || "").toLowerCase().includes(q) ||
    (b.subtitle || "").toLowerCase().includes(q);
  const filteredOthers = otherBanners.filter(matches);

  return (
    <div className="max-w-7xl mx-auto space-y-10 pb-10 px-4 md:px-0">
      {/* ── Header ── */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-sm font-medium text-primary">Admin Section</h1>
          <h2 className="text-3xl font-black tracking-tight text-slate-900 dark:text-white mt-1">Banners & Home Carousel</h2>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1">
            Control the slides in the app&apos;s home hero carousel and the promo banners shown elsewhere in the app.
          </p>
        </div>
      </div>

      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-40 rounded-2xl" />
          <Skeleton className="h-20 rounded-2xl" />
        </div>
      ) : error ? (
        <div className="text-center py-12 bg-white dark:bg-slate-900/30 border border-slate-200 dark:border-slate-800 rounded-3xl">
          <p className="text-slate-500 text-sm">Failed to load banners.</p>
        </div>
      ) : (
        <>
          {/* ── Home hero carousel ── */}
          <section className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div>
                <h3 className="text-lg font-black text-slate-900 dark:text-white flex items-center gap-2">
                  <GalleryHorizontal className="w-5 h-5 text-primary" /> Home Hero Carousel
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Live slides show in this order at the top of the app&apos;s home screen. If none are live, the app falls back to its built-in slides.
                </p>
              </div>
              <GlassPurpleButton onClick={() => openAdd(HERO_POSITION)} className="px-5 py-2 rounded-2xl">
                <Plus className="w-4 h-4" /> Add Slide
              </GlassPurpleButton>
            </div>

            {heroSlides.length === 0 ? (
              <div className="text-center py-10 border border-dashed border-slate-300 dark:border-slate-700 rounded-3xl text-xs text-slate-500">
                No carousel slides yet. The app shows its built-in slides.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
                {heroSlides.map((slide, i) => {
                  const state = liveState(slide);
                  const incomplete = !slide.title || !slide.imageUrl;
                  return (
                    <Card key={slide.id} className={`overflow-hidden flex flex-col border-muted/65 shadow-xs ${state === "live" ? "" : "opacity-70"}`}>
                      <div className="relative">
                        <HeroSlidePreview
                          title={slide.title || ""}
                          subtitle={slide.subtitle || ""}
                          ctaLabel={slide.ctaLabel || ""}
                          link={slide.link || ""}
                          imageUrl={slide.imageUrl}
                          bgColor={slide.bgColor || ""}
                        />
                        <div className="absolute top-2 left-2 flex items-center gap-1.5">
                          <span className="text-[10px] font-extrabold px-2 py-0.5 bg-black/50 text-white rounded-md">#{i + 1}</span>
                          <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-md ${STATE_BADGE[state].cls}`}>
                            {STATE_BADGE[state].label}
                          </span>
                          {builtInKey(slide.imageUrl) && (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-md bg-white/70 text-slate-700">App art</span>
                          )}
                        </div>
                      </div>
                      <CardContent className="pt-3 pb-0 flex flex-col gap-1 text-xs text-muted-foreground">
                        <div className="flex justify-between gap-2">
                          <span>Link</span>
                          <span className="font-semibold text-foreground truncate max-w-[200px]" title={slide.link || "none"}>
                            {slide.link || "none"}
                          </span>
                        </div>
                        {(slide.startDate || slide.endDate) && (
                          <div className="flex justify-between gap-2">
                            <span>Schedule</span>
                            <span className="font-semibold text-foreground">
                              {slide.startDate ? new Date(slide.startDate).toLocaleDateString() : "now"} –{" "}
                              {slide.endDate ? new Date(slide.endDate).toLocaleDateString() : "no end"}
                            </span>
                          </div>
                        )}
                        {incomplete && <p className="text-amber-600">Needs a title and image to show in the app.</p>}
                      </CardContent>
                      <CardFooter className="flex items-center justify-between gap-2 pt-3 mt-auto border-t border-muted/30 bg-muted/20">
                        <div className="flex items-center gap-1">
                          <Button size="icon-sm" variant="outline" title="Move earlier" disabled={i === 0 || quickMutation.isPending} onClick={() => moveSlide(i, -1)} className="cursor-pointer">
                            <ArrowUp className="w-3.5 h-3.5" />
                          </Button>
                          <Button size="icon-sm" variant="outline" title="Move later" disabled={i === heroSlides.length - 1 || quickMutation.isPending} onClick={() => moveSlide(i, 1)} className="cursor-pointer">
                            <ArrowDown className="w-3.5 h-3.5" />
                          </Button>
                          <div className="flex items-center gap-1.5 ml-2">
                            <Switch
                              checked={slide.isActive}
                              disabled={quickMutation.isPending}
                              onCheckedChange={(v) => quickMutation.mutate([{ banner: slide, patch: { isActive: v } }])}
                              aria-label={slide.isActive ? "Switch slide off" : "Switch slide on"}
                            />
                            <span className="text-[11px] text-slate-500">{slide.isActive ? "On" : "Off"}</span>
                          </div>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <Button size="sm" variant="outline" onClick={() => openEdit(slide)} className="cursor-pointer">
                            <Edit className="w-3.5 h-3.5 mr-1" /> Edit
                          </Button>
                          <Button size="icon-sm" variant="destructive" title="Delete slide" onClick={() => handleDelete(slide)} className="cursor-pointer">
                            <Trash2 className="w-3.5 h-3.5" />
                          </Button>
                        </div>
                      </CardFooter>
                    </Card>
                  );
                })}
              </div>
            )}
          </section>

          {/* ── Other promo banners ── */}
          <section className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
              <div>
                <h3 className="text-lg font-black text-slate-900 dark:text-white">Promo Banners</h3>
                <p className="text-xs text-slate-500 mt-0.5">Banners for the marketplace and profile screens.</p>
              </div>
              <div className="flex items-center gap-3">
                <div className="relative w-64">
                  <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
                  <Input placeholder="Search banners..." value={searchQuery} onChange={(e) => setSearchQuery(e.target.value)} className="pl-9 h-9 w-full" />
                </div>
                <GlassPurpleButton onClick={() => openAdd("marketplace_top")} className="px-5 py-2 rounded-2xl">
                  <Plus className="w-4 h-4" /> Add Banner
                </GlassPurpleButton>
              </div>
            </div>

            {filteredOthers.length === 0 ? (
              <div className="text-center py-12 bg-white/40 dark:bg-slate-900/20 border border-slate-200/80 dark:border-slate-800/50 rounded-3xl flex flex-col items-center justify-center space-y-2">
                <AlertCircle className="w-8 h-8 text-slate-400" />
                <p className="text-xs text-slate-500">{otherBanners.length ? "No banners match your search." : "No promo banners yet."}</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {filteredOthers.map((banner) => {
                  const previewStyle: React.CSSProperties = { color: banner.textColor };
                  const img = previewSrc(banner.imageUrl);
                  if (banner.bannerType === "color" && banner.bgColor) {
                    previewStyle.backgroundColor = banner.bgColor;
                  } else if (banner.bannerType === "gradient" && banner.gradientColors?.length) {
                    previewStyle.background = `linear-gradient(135deg, ${banner.gradientColors.join(", ")})`;
                  } else if (img) {
                    previewStyle.backgroundImage = `url(${img})`;
                    previewStyle.backgroundSize = "cover";
                    previewStyle.backgroundPosition = "center";
                  } else {
                    previewStyle.backgroundColor = "#2a0207";
                  }
                  const state = liveState(banner);

                  return (
                    <Card key={banner.id} className="overflow-hidden flex flex-col h-full justify-between border-muted/65 shadow-xs">
                      <div style={previewStyle} className="h-32 p-4 flex flex-col justify-end relative rounded-t-xl overflow-hidden">
                        <div className="absolute top-3 right-3 flex items-center gap-2">
                          <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 bg-black/40 text-white rounded-md backdrop-blur-sm">
                            {POSITIONS.find((p) => p.value === banner.position)?.label ?? banner.position}
                          </span>
                          <span className={`text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-md ${STATE_BADGE[state].cls}`}>
                            {STATE_BADGE[state].label}
                          </span>
                        </div>
                        <div>
                          <h3 className="font-extrabold text-lg leading-tight line-clamp-1">{banner.title || "No Title"}</h3>
                          <p className="text-xs opacity-80 mt-0.5 line-clamp-1">{banner.subtitle || "No Subtitle"}</p>
                        </div>
                      </div>

                      <CardContent className="pt-4 pb-0 flex flex-col gap-1.5 text-xs text-muted-foreground">
                        <div className="flex justify-between items-center">
                          <span>Target Link:</span>
                          <span className="font-semibold text-foreground truncate max-w-[160px]" title={banner.link || "none"}>
                            {banner.link || "none"}
                          </span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span>Display Order:</span>
                          <span className="font-semibold text-foreground">{banner.displayOrder}</span>
                        </div>
                      </CardContent>

                      <CardFooter className="flex items-center justify-end gap-2 pt-4 border-t border-muted/30 bg-muted/20">
                        <Button size="sm" variant="outline" onClick={() => openEdit(banner)} className="cursor-pointer">
                          <Edit className="w-3.5 h-3.5 mr-1" /> Edit
                        </Button>
                        <Button size="sm" variant="destructive" onClick={() => handleDelete(banner)} className="cursor-pointer">
                          <Trash2 className="w-3.5 h-3.5 mr-1" /> Delete
                        </Button>
                      </CardFooter>
                    </Card>
                  );
                })}
              </div>
            )}
          </section>
        </>
      )}

      {/* ── Create Dialog ── */}
      <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
        <DialogContent className="sm:max-w-2xl rounded-3xl p-6 overflow-y-auto max-h-[88vh]">
          <DialogHeader>
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-lg bg-primary/10 text-primary">
                <Sparkles className="w-5 h-5" />
              </div>
              <DialogTitle className="text-lg font-black text-slate-900 dark:text-white">
                {form.position === HERO_POSITION ? "Add Carousel Slide" : "Create Promo Banner"}
              </DialogTitle>
            </div>
          </DialogHeader>
          <form onSubmit={handleCreate} className="space-y-4 mt-2">
            <BannerFields form={form} set={set} idPrefix="create" />
            <Button type="submit" disabled={createMutation.isPending} className="w-full flex items-center justify-center gap-2 h-10 text-white font-bold cursor-pointer mt-2">
              {createMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Saving...
                </>
              ) : form.position === HERO_POSITION ? (
                "Save Slide"
              ) : (
                "Save Banner"
              )}
            </Button>
          </form>
        </DialogContent>
      </Dialog>

      {/* ── Edit Dialog ── */}
      <Dialog open={!!editTarget} onOpenChange={(isOpen) => !isOpen && setEditTarget(null)}>
        <DialogContent className="sm:max-w-2xl rounded-3xl p-6 overflow-y-auto max-h-[88vh]">
          <DialogHeader>
            <div className="flex items-center gap-2">
              <div className="p-2 rounded-lg bg-primary/10 text-primary">
                <Edit className="w-5 h-5" />
              </div>
              <DialogTitle className="text-lg font-black text-slate-900 dark:text-white">
                {form.position === HERO_POSITION ? "Edit Carousel Slide" : "Edit Promo Banner"}
              </DialogTitle>
            </div>
          </DialogHeader>
          <form onSubmit={handleUpdate} className="space-y-4 mt-2">
            <BannerFields form={form} set={set} idPrefix="edit" />
            <Button type="submit" disabled={updateMutation.isPending} className="w-full flex items-center justify-center gap-2 h-10 text-white font-bold cursor-pointer mt-2">
              {updateMutation.isPending ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" /> Saving changes...
                </>
              ) : (
                "Save Changes"
              )}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
