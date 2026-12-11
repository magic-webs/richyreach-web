"use client";

import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { AlertCircle, Eye, Loader2, Mail, Send, PauseCircle } from "lucide-react";
import { toast } from "sonner";
import { useAuth } from "../../layout-shell";
import { api } from "@/lib/api-client";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { NativeSelect, NativeSelectOption } from "@/components/ui/native-select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";

interface EmailRow {
  key: string;
  name: string;
  trigger: string;
  audience: "creators" | "brands" | "both";
  category: string;
  kind: "event" | "scheduled";
  enabled: boolean;
  sent7d: number;
  failed7d: number;
}

interface CategoryRow {
  key: string;
  label: string;
  optional: boolean;
  unsubscribed: number;
}

interface EmailList {
  allEnabled: boolean;
  categories: CategoryRow[];
  emails: EmailRow[];
}

interface LogRow {
  id: string;
  key: string;
  to: string;
  subject: string;
  status: "sending" | "sent" | "failed";
  error: string | null;
  isTest: boolean;
  createdAt: string;
  userName: string | null;
  userRole: string | null;
}

const TAB_CLASS =
  "flex-1 rounded-lg text-sm font-semibold px-6 py-2.5 hover:text-primary data-[state=active]:bg-white dark:data-[state=active]:bg-slate-900 data-[state=active]:shadow-sm";

const AUDIENCE_LABEL: Record<EmailRow["audience"], string> = {
  creators: "Creators",
  brands: "Brands",
  both: "Creators & brands",
};

async function call<T>(path: string, init?: RequestInit): Promise<T> {
  const res = await api(path, init);
  const json = await res.json().catch(() => ({}));
  if (!res.ok || !json.success) throw new Error(json.error || json.message || "Request failed");
  return json.data as T;
}

export default function AdminEmailsPage() {
  const { user } = useAuth();

  if (user.role !== "admin") {
    return (
      <div className="flex items-center justify-center min-h-[50vh]">
        <p className="text-slate-500">Admin access required.</p>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto space-y-8 pb-10 px-4 md:px-0">
      <div>
        <h1 className="text-sm font-medium text-primary">Admin Section</h1>
        <h2 className="text-3xl font-black tracking-tight text-slate-900 dark:text-white mt-1">Emails</h2>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1 max-w-2xl">
          Automatic emails RichyReach sends to creators and brands. Turn any of them off, preview them, send yourself a
          test, and see every email that went out.
        </p>
      </div>

      <Tabs defaultValue="emails" className="space-y-6">
        <TabsList className="bg-slate-100 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 p-1.5 rounded-xl inline-flex w-full overflow-x-auto">
          <TabsTrigger value="emails" className={TAB_CLASS}>
            Emails
          </TabsTrigger>
          <TabsTrigger value="log" className={TAB_CLASS}>
            Delivery log
          </TabsTrigger>
        </TabsList>
        <TabsContent value="emails">
          <EmailsTab />
        </TabsContent>
        <TabsContent value="log">
          <LogTab />
        </TabsContent>
      </Tabs>
    </div>
  );
}

function EmailsTab() {
  const queryClient = useQueryClient();
  const [pendingKey, setPendingKey] = useState<string | null>(null);
  const [previewKey, setPreviewKey] = useState<string | null>(null);
  const [testKey, setTestKey] = useState<string | null>(null);

  const { data, isLoading, isError } = useQuery<EmailList>({
    queryKey: ["admin", "emails"],
    queryFn: () => call<EmailList>("/admin/emails"),
  });

  const toggle = useMutation({
    mutationFn: ({ key, enabled }: { key: string; enabled: boolean }) =>
      call(`/admin/emails/${key}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ enabled }),
      }),
    onMutate: ({ key }) => setPendingKey(key),
    onSuccess: (_d, { key, enabled }) => {
      queryClient.setQueryData<EmailList>(["admin", "emails"], (old) =>
        !old
          ? old
          : key === "all"
            ? { ...old, allEnabled: enabled }
            : { ...old, emails: old.emails.map((e) => (e.key === key ? { ...e, enabled } : e)) }
      );
      const name = key === "all" ? "All emails" : data?.emails.find((e) => e.key === key)?.name ?? "Email";
      toast.success(`${name} ${enabled ? "turned on" : "turned off"}`);
    },
    onError: (err: Error) => toast.error(err.message),
    onSettled: () => setPendingKey(null),
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 w-full rounded-3xl" />
        <Skeleton className="h-64 w-full rounded-3xl" />
      </div>
    );
  }
  if (isError || !data) {
    return (
      <div className="flex items-center gap-2 rounded-2xl bg-destructive/10 p-4 text-sm text-destructive">
        <AlertCircle className="w-4 h-4 shrink-0" />
        Could not load emails. Refresh the page to try again.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Master switch */}
      <Card className="rounded-3xl">
        <CardContent className="flex items-start justify-between gap-4 pt-6">
          <div className="flex items-start gap-3">
            <div className={`mt-0.5 rounded-xl p-2 ${data.allEnabled ? "bg-primary/10" : "bg-destructive/10"}`}>
              {data.allEnabled ? <Mail className="w-4 h-4 text-primary" /> : <PauseCircle className="w-4 h-4 text-destructive" />}
            </div>
            <div>
              <p className="text-sm font-semibold text-foreground">Send automatic emails</p>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 max-w-xl">
                {data.allEnabled
                  ? "On. Each email below follows its own switch."
                  : "Paused. No automatic email goes out, whatever the switches below say. Sign-in codes are not affected."}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            {pendingKey === "all" && <Loader2 className="w-4 h-4 animate-spin text-slate-400" />}
            <Switch
              checked={data.allEnabled}
              disabled={pendingKey === "all"}
              onCheckedChange={(v) => toggle.mutate({ key: "all", enabled: v })}
            />
          </div>
        </CardContent>
      </Card>

      {data.categories.map((cat) => {
        const emails = data.emails.filter((e) => e.category === cat.key);
        if (emails.length === 0) return null;
        return (
          <Card key={cat.key} className="rounded-3xl">
            <CardHeader>
              <CardTitle className="flex flex-wrap items-center gap-2">
                {cat.label}
                {cat.optional ? (
                  <Badge variant="outline" className="font-normal">
                    Users can unsubscribe · {cat.unsubscribed} unsubscribed
                  </Badge>
                ) : (
                  <Badge variant="secondary" className="font-normal">
                    Essential · no unsubscribe link
                  </Badge>
                )}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              {emails.map((email) => (
                <div
                  key={email.key}
                  className={`flex flex-col md:flex-row md:items-center justify-between gap-4 rounded-2xl border border-slate-200 dark:border-slate-800 p-4 ${
                    !email.enabled || !data.allEnabled ? "opacity-60" : ""
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-sm font-semibold text-foreground">{email.name}</p>
                      <Badge variant="outline" className="font-normal">
                        {AUDIENCE_LABEL[email.audience]}
                      </Badge>
                      <Badge variant="ghost" className="font-normal text-slate-500">
                        {email.kind === "event" ? "When it happens" : "Scheduled"}
                      </Badge>
                    </div>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{email.trigger}</p>
                    <p className="text-xs text-slate-400 mt-1">
                      Last 7 days: {email.sent7d} sent
                      {email.failed7d > 0 && <span className="text-destructive"> · {email.failed7d} failed</span>}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Button variant="outline" size="sm" onClick={() => setPreviewKey(email.key)}>
                      <Eye /> Preview
                    </Button>
                    <Button variant="outline" size="sm" onClick={() => setTestKey(email.key)}>
                      <Send /> Test
                    </Button>
                    <div className="w-12 flex justify-end">
                      {pendingKey === email.key ? (
                        <Loader2 className="w-4 h-4 animate-spin text-slate-400" />
                      ) : (
                        <Switch
                          checked={email.enabled}
                          aria-label={`${email.name} on or off`}
                          onCheckedChange={(v) => toggle.mutate({ key: email.key, enabled: v })}
                        />
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </CardContent>
          </Card>
        );
      })}

      <PreviewDialog emailKey={previewKey} onClose={() => setPreviewKey(null)} />
      <TestDialog email={data.emails.find((e) => e.key === testKey) ?? null} onClose={() => setTestKey(null)} />
    </div>
  );
}

function PreviewDialog({ emailKey, onClose }: { emailKey: string | null; onClose: () => void }) {
  const { data, isLoading, isError } = useQuery<{ subject: string; html: string }>({
    queryKey: ["admin", "emails", "preview", emailKey],
    queryFn: () => call(`/admin/emails/${emailKey}/preview`),
    enabled: !!emailKey,
  });

  return (
    <Dialog open={!!emailKey} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>Preview</DialogTitle>
          <DialogDescription>{data ? `Subject: ${data.subject}` : "Sample content, addressed to you."}</DialogDescription>
        </DialogHeader>
        {isLoading ? (
          <Skeleton className="h-[60vh] w-full rounded-xl" />
        ) : isError || !data ? (
          <p className="text-sm text-destructive">Could not load the preview.</p>
        ) : (
          <iframe
            title="Email preview"
            srcDoc={data.html}
            sandbox=""
            className="h-[60vh] w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-[#f7f1ec]"
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function TestDialog({ email, onClose }: { email: EmailRow | null; onClose: () => void }) {
  const { user } = useAuth();
  const [to, setTo] = useState("");
  const queryClient = useQueryClient();

  React.useEffect(() => {
    if (email) setTo(user.email ?? "");
  }, [email, user.email]);

  const send = useMutation({
    mutationFn: () =>
      call<{ to: string }>(`/admin/emails/${email!.key}/test`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ to }),
      }),
    onSuccess: (d) => {
      toast.success(`Test sent to ${d.to}`);
      queryClient.invalidateQueries({ queryKey: ["admin", "emails", "log"] });
      onClose();
    },
    onError: (err: Error) => toast.error(err.message),
  });

  return (
    <Dialog open={!!email} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Send a test</DialogTitle>
          <DialogDescription>
            Sends the sample of “{email?.name}” with “[Test]” in the subject. It goes out even if this email is switched
            off.
          </DialogDescription>
        </DialogHeader>
        <Input type="email" value={to} onChange={(e) => setTo(e.target.value)} placeholder="name@example.com" />
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button onClick={() => send.mutate()} disabled={!to.trim() || send.isPending}>
            {send.isPending ? <Loader2 className="animate-spin" /> : <Send />} Send test
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

function LogTab() {
  const [key, setKey] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const pageSize = 25;

  const { data: list } = useQuery<EmailList>({
    queryKey: ["admin", "emails"],
    queryFn: () => call<EmailList>("/admin/emails"),
  });
  const names = new Map(list?.emails.map((e) => [e.key, e.name]));

  const { data, isLoading, isError } = useQuery<{ rows: LogRow[]; total: number }>({
    queryKey: ["admin", "emails", "log", key, status, page],
    queryFn: () => {
      const q = new URLSearchParams({ page: String(page), pageSize: String(pageSize) });
      if (key) q.set("key", key);
      if (status) q.set("status", status);
      return call(`/admin/emails/log?${q.toString()}`);
    },
    placeholderData: (prev) => prev,
  });

  const pages = data ? Math.max(1, Math.ceil(data.total / pageSize)) : 1;

  return (
    <Card className="rounded-3xl">
      <CardHeader>
        <CardTitle>Delivery log</CardTitle>
        <CardDescription>Every automatic email and test send, newest first.</CardDescription>
        <div className="flex flex-wrap gap-2 pt-2">
          <NativeSelect
            value={key}
            onChange={(e) => {
              setKey(e.target.value);
              setPage(1);
            }}
          >
            <NativeSelectOption value="">All emails</NativeSelectOption>
            {list?.emails.map((e) => (
              <NativeSelectOption key={e.key} value={e.key}>
                {e.name}
              </NativeSelectOption>
            ))}
          </NativeSelect>
          <NativeSelect
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
          >
            <NativeSelectOption value="">Any status</NativeSelectOption>
            <NativeSelectOption value="sent">Sent</NativeSelectOption>
            <NativeSelectOption value="failed">Failed</NativeSelectOption>
          </NativeSelect>
        </div>
      </CardHeader>
      <CardContent>
        {isLoading ? (
          <Skeleton className="h-64 w-full rounded-2xl" />
        ) : isError || !data ? (
          <p className="text-sm text-destructive">Could not load the log.</p>
        ) : data.rows.length === 0 ? (
          <p className="text-sm text-slate-500 py-10 text-center">No emails yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="text-left text-xs text-slate-500 border-b border-slate-200 dark:border-slate-800">
                  <th className="py-2 pr-4 font-medium">When</th>
                  <th className="py-2 pr-4 font-medium">Email</th>
                  <th className="py-2 pr-4 font-medium">To</th>
                  <th className="py-2 font-medium">Status</th>
                </tr>
              </thead>
              <tbody>
                {data.rows.map((row) => (
                  <tr key={row.id} className="border-b border-slate-100 dark:border-slate-900 align-top">
                    <td className="py-3 pr-4 whitespace-nowrap text-slate-500">
                      {new Date(row.createdAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
                    </td>
                    <td className="py-3 pr-4">
                      <p className="font-medium text-foreground">{names.get(row.key) ?? row.key}</p>
                      <p className="text-xs text-slate-500">{row.subject}</p>
                    </td>
                    <td className="py-3 pr-4">
                      <p className="text-foreground">{row.userName ?? "—"}</p>
                      <p className="text-xs text-slate-500">{row.to}</p>
                    </td>
                    <td className="py-3">
                      <div className="flex flex-wrap gap-1">
                        <Badge variant={row.status === "failed" ? "destructive" : row.status === "sent" ? "secondary" : "outline"}>
                          {row.status === "sent" ? "Sent" : row.status === "failed" ? "Failed" : "Sending"}
                        </Badge>
                        {row.isTest && <Badge variant="outline">Test</Badge>}
                      </div>
                      {row.error && <p className="text-xs text-destructive mt-1 max-w-xs break-words">{row.error}</p>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        {data && data.total > pageSize && (
          <div className="flex items-center justify-between pt-4 text-sm text-slate-500">
            <span>
              Page {page} of {pages} · {data.total} emails
            </span>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                Previous
              </Button>
              <Button variant="outline" size="sm" disabled={page >= pages} onClick={() => setPage((p) => p + 1)}>
                Next
              </Button>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
