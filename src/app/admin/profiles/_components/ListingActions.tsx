"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { toast } from "sonner";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter, DialogDescription } from "@/components/ui/dialog";
import { api } from "@/lib/api-client";

type Kind = "campaign" | "arena";
type Field = { key: string; label: string; type?: "text" | "textarea" | "number" | "date" | "url"; wide?: boolean };

const CAMPAIGN_FIELDS: Field[] = [
  { key: "title", label: "Title", wide: true },
  { key: "description", label: "Description", type: "textarea", wide: true },
  { key: "category", label: "Category" },
  { key: "campaignType", label: "Type" },
  { key: "objective", label: "Objective" },
  { key: "brandName", label: "Brand name shown" },
  { key: "numCreators", label: "Creators wanted", type: "number" },
  { key: "costPerCreator", label: "Cost per creator (₹)", type: "number" },
  { key: "reelCount", label: "Reels per creator", type: "number" },
  { key: "storyCount", label: "Stories per creator", type: "number" },
  { key: "location", label: "Location" },
  { key: "gender", label: "Gender" },
  { key: "ageRange", label: "Age range" },
  { key: "creatorSize", label: "Creator size" },
  { key: "targetLanguage", label: "Language" },
  { key: "brandTone", label: "Brand tone" },
  { key: "hashtags", label: "Hashtags", wide: true },
  { key: "mustMention", label: "Must mention", type: "textarea", wide: true },
  { key: "referenceLinks", label: "Reference links (comma separated)", type: "textarea", wide: true },
  { key: "applicationDeadline", label: "Apply by", type: "date" },
  { key: "startDate", label: "Starts", type: "date" },
  { key: "endDate", label: "Ends", type: "date" },
  { key: "prodName", label: "Product name" },
  { key: "prodValue", label: "Product value (₹)", type: "number" },
  { key: "prodSku", label: "Product SKU" },
  { key: "prodShipping", label: "Product shipping" },
  { key: "prodUrl", label: "Product link", type: "url", wide: true },
  { key: "prodDescription", label: "Product description", type: "textarea", wide: true },
];

const ARENA_FIELDS: Field[] = [
  { key: "title", label: "Title", wide: true },
  { key: "description", label: "Description", type: "textarea", wide: true },
  { key: "category", label: "Category" },
  { key: "maxParticipants", label: "Max participants", type: "number" },
  { key: "startDate", label: "Starts", type: "date" },
  { key: "endDate", label: "Ends", type: "date" },
  { key: "businessName", label: "Business name" },
  { key: "googleMapsLink", label: "Google Maps link", type: "url" },
  { key: "reviewGuidelines", label: "What creators should do", type: "textarea", wide: true },
  { key: "verificationRules", label: "Verification rules", type: "textarea", wide: true },
];

/** Verification rules are stored as a JSON string; edit the sentence inside it when that's what it is. */
function rulesToText(raw?: string | null) {
  if (!raw) return { text: "", isJsonText: true };
  try {
    const v = JSON.parse(raw);
    return typeof v === "string" ? { text: v, isJsonText: true } : { text: raw, isJsonText: false };
  } catch {
    return { text: raw, isJsonText: false };
  }
}

/** Date columns hold "YYYY-MM-DD" (sometimes a full ISO time); the date input needs the first 10 chars. */
const toDateInput = (v: unknown) => (typeof v === "string" ? v.slice(0, 10) : "");

function initialForm(kind: Kind, item: any) {
  const fields = kind === "campaign" ? CAMPAIGN_FIELDS : ARENA_FIELDS;
  const form: Record<string, string> = {};
  for (const f of fields) {
    const v = item[f.key];
    form[f.key] = f.type === "date" ? toDateInput(v) : v === null || v === undefined ? "" : String(v);
  }
  if (kind === "arena") form.verificationRules = rulesToText(item.verificationRules).text;
  return form;
}

/** Loads the full record (list rows don't carry every field), then shows the form. */
function EditDialog({ kind, id, open, onOpenChange }: { kind: Kind; id: string; open: boolean; onOpenChange: (o: boolean) => void }) {
  const { data, isLoading, error } = useQuery({
    queryKey: ["admin-listing-detail", kind, id],
    queryFn: async () => {
      const res = await api(`/admin/${kind === "campaign" ? "campaigns" : "arenas"}/${id}`);
      const json = await res.json() as any;
      if (!json.success) throw new Error(json.error || json.message || "Failed to load");
      return json.data;
    },
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle>Edit {kind === "campaign" ? "campaign" : "arena"}</DialogTitle>
          <DialogDescription>
            Status, budget and payouts can&apos;t be changed here; they follow the brand&apos;s own flow.
          </DialogDescription>
        </DialogHeader>
        {isLoading ? (
          <p className="text-sm text-muted-foreground py-6 text-center">Loading…</p>
        ) : error || !data ? (
          <p className="text-sm text-destructive py-6 text-center">Couldn&apos;t load: {(error as Error | null)?.message || "not found"}</p>
        ) : (
          <EditForm kind={kind} item={data} onDone={() => onOpenChange(false)} />
        )}
      </DialogContent>
    </Dialog>
  );
}

function EditForm({ kind, item, onDone }: { kind: Kind; item: any; onDone: () => void }) {
  const queryClient = useQueryClient();
  const fields = kind === "campaign" ? CAMPAIGN_FIELDS : ARENA_FIELDS;
  const [form, setForm] = useState<Record<string, string>>(() => initialForm(kind, item));
  const original = initialForm(kind, item);

  const save = useMutation({
    mutationFn: async () => {
      // Send only what changed, converted back to the column's type.
      const updates: Record<string, unknown> = {};
      for (const f of fields) {
        if (form[f.key] === original[f.key]) continue;
        const raw = form[f.key].trim();
        if (f.type === "number") {
          const n = raw === "" ? 0 : Number(raw);
          if (!Number.isFinite(n) || n < 0) throw new Error(`${f.label} must be a number`);
          updates[f.key] = Math.round(n);
        } else if (f.key === "verificationRules") {
          const { isJsonText } = rulesToText(item.verificationRules);
          if (isJsonText) updates[f.key] = raw ? JSON.stringify(raw) : null;
          else {
            try { JSON.parse(raw); } catch { throw new Error("Verification rules must be valid JSON"); }
            updates[f.key] = raw;
          }
        } else {
          updates[f.key] = raw === "" && f.key !== "title" && f.key !== "description" ? null : raw;
        }
      }
      if (Object.keys(updates).length === 0) return null;

      const res = await api(`/admin/${kind === "campaign" ? "campaigns" : "arenas"}/${item.id}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(updates),
      });
      const json = await res.json() as any;
      if (!json.success) throw new Error(json.error || json.message || "Failed to save");
      return json.data;
    },
    onSuccess: (data) => {
      toast.success(data ? `${kind === "campaign" ? "Campaign" : "Arena"} updated` : "No changes to save");
      queryClient.invalidateQueries({ queryKey: ["admin-listing", kind] });
      queryClient.invalidateQueries({ queryKey: ["admin-listing-detail", kind, item.id] });
      onDone();
    },
    onError: (err: any) => toast.error(err?.message || "Failed to save"),
  });

  const inputClass = "w-full px-3 py-2 text-sm bg-background border border-primary/20 rounded-xl text-foreground placeholder-primary/40 outline-none focus:border-primary/50";
  const labelClass = "text-xs font-bold text-primary/70 mb-1 block uppercase tracking-wider";

  return (
    <>
        <form
          id={`edit-${item.id}`}
          onSubmit={(e) => { e.preventDefault(); save.mutate(); }}
          className="grid grid-cols-1 md:grid-cols-2 gap-4 py-2"
        >
          {fields.map((f) => (
            <div key={f.key} className={f.wide ? "md:col-span-2" : undefined}>
              <label htmlFor={`${item.id}-${f.key}`} className={labelClass}>{f.label}</label>
              {f.type === "textarea" ? (
                <textarea
                  id={`${item.id}-${f.key}`}
                  rows={f.key === "description" ? 5 : 3}
                  value={form[f.key]}
                  onChange={(e) => setForm((p) => ({ ...p, [f.key]: e.target.value }))}
                  className={inputClass}
                />
              ) : (
                <input
                  id={`${item.id}-${f.key}`}
                  type={f.type || "text"}
                  min={f.type === "number" ? 0 : undefined}
                  required={f.key === "title"}
                  value={form[f.key]}
                  onChange={(e) => setForm((p) => ({ ...p, [f.key]: e.target.value }))}
                  className={inputClass}
                />
              )}
            </div>
          ))}
        </form>
        <DialogFooter>
          <button type="button" onClick={onDone} className="px-4 py-2 rounded-xl bg-primary/10 hover:bg-primary/20 text-primary text-sm font-bold cursor-pointer">
            Cancel
          </button>
          <button type="submit" form={`edit-${item.id}`} disabled={save.isPending} className="px-4 py-2 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-sm font-bold cursor-pointer disabled:opacity-50">
            {save.isPending ? "Saving…" : "Save changes"}
          </button>
        </DialogFooter>
    </>
  );
}

function DeleteDialog({ kind, item, open, onOpenChange, afterDelete }: { kind: Kind; item: any; open: boolean; onOpenChange: (o: boolean) => void; afterDelete?: () => void }) {
  const queryClient = useQueryClient();
  const del = useMutation({
    mutationFn: async () => {
      const res = await api(`/admin/${kind === "campaign" ? "campaigns" : "arenas"}/${item.id}`, { method: "DELETE" });
      const json = await res.json() as any;
      if (!json.success) throw new Error(json.error || json.message || "Failed to delete");
    },
    onSuccess: () => {
      toast.success(kind === "campaign" ? "Campaign deleted and refunded" : "Arena cancelled and refunded");
      queryClient.invalidateQueries({ queryKey: ["admin-listing", kind] });
      queryClient.invalidateQueries({ queryKey: ["admin-listing-detail", kind, item.id] });
      queryClient.invalidateQueries({ queryKey: ["admin-submissions"] });
      onOpenChange(false);
      afterDelete?.();
    },
    onError: (err: any) => toast.error(err?.message || "Failed to delete"),
  });

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>{kind === "campaign" ? "Delete this campaign?" : "Delete this arena?"}</DialogTitle>
          <DialogDescription>
            {kind === "campaign"
              ? <>“{item.title}” will be removed for good, with its applications. Any money still held for it goes back to {item.companyName || "the brand"}&apos;s wallet. This isn&apos;t possible once creators have been accepted.</>
              : <>“{item.title}” will be cancelled. Every creator who paid an entry fee gets it back, and the unspent prize pool goes back to {item.companyName || "the brand"}&apos;s wallet.</>}
          </DialogDescription>
        </DialogHeader>
        <DialogFooter>
          <button type="button" onClick={() => onOpenChange(false)} className="px-4 py-2 rounded-xl bg-primary/10 hover:bg-primary/20 text-primary text-sm font-bold cursor-pointer">
            Keep it
          </button>
          <button type="button" onClick={() => del.mutate()} disabled={del.isPending} className="px-4 py-2 rounded-xl bg-destructive hover:bg-destructive/90 text-destructive-foreground text-sm font-bold cursor-pointer disabled:opacity-50">
            {del.isPending ? "Deleting…" : kind === "campaign" ? "Delete campaign" : "Delete arena"}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** Edit and Delete buttons for one campaign or arena, with their dialogs. */
export function ListingActions({ kind, item, redirectAfterDelete = false }: { kind: Kind; item: any; redirectAfterDelete?: boolean }) {
  const router = useRouter();
  const [editing, setEditing] = useState(false);
  const [deleting, setDeleting] = useState(false);
  // An arena that is already over can't be cancelled again.
  const canDelete = kind === "campaign" || !["cancelled", "completed"].includes(item.status);
  const btn = "px-4 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer";

  return (
    <>
      <button type="button" onClick={() => setEditing(true)} className={`${btn} bg-primary/10 hover:bg-primary/20 text-primary`}>
        Edit
      </button>
      {canDelete && (
        <button type="button" onClick={() => setDeleting(true)} className={`${btn} bg-destructive/10 hover:bg-destructive/20 text-destructive`}>
          Delete
        </button>
      )}
      {/* Mounted only while open, so the form starts from the latest data each time. */}
      {editing && <EditDialog kind={kind} id={item.id} open={editing} onOpenChange={setEditing} />}
      {deleting && (
        <DeleteDialog
          kind={kind}
          item={item}
          open={deleting}
          onOpenChange={setDeleting}
          afterDelete={redirectAfterDelete && kind === "campaign" ? () => router.push("/admin/campaigns") : undefined}
        />
      )}
    </>
  );
}
