import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api-client";

const formatRupees = (coins: number) =>
  `₹${(coins / 100).toLocaleString("en-IN", { minimumFractionDigits: 0, maximumFractionDigits: 2 })}`;

/** Shows the owner's wallet balance and lets an admin add rupees to it. */
export function WalletCredit({
  accountId,
  accountType,
  walletCoins,
  onCredit,
}: {
  accountId: string;
  accountType: "influencer" | "brand";
  walletCoins: number;
  onCredit: (accountId: string, accountType: "influencer" | "brand", coins: number, note?: string) => Promise<void>;
}) {
  const [open, setOpen] = useState(false);
  const [rupees, setRupees] = useState("");
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const [showHistory, setShowHistory] = useState(false);

  const history = useQuery({
    queryKey: ["admin-wallet-tx", accountType, accountId],
    queryFn: async () => {
      const res = await api(`/admin/wallet-transactions?accountType=${accountType}&accountId=${encodeURIComponent(accountId)}`);
      const json = await res.json() as any;
      if (!json.success) throw new Error(json.error || json.message || "Failed to load transactions");
      return json.data.transactions as WalletTx[];
    },
    enabled: showHistory,
  });

  const amount = Number(rupees);
  const coins = Math.round(amount * 100);
  const valid = rupees !== "" && Number.isFinite(amount) && coins > 0;

  const submit = async () => {
    if (!valid || saving) return;
    if (!window.confirm(`Add ${formatRupees(coins)} to this ${accountType} wallet?`)) return;
    setSaving(true);
    try {
      await onCredit(accountId, accountType, coins, note.trim() || undefined);
      setRupees("");
      setNote("");
      setOpen(false);
    } catch {
      // The page shows the error toast; keep the form open so the admin can retry.
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="pt-3 border-t border-primary/10 space-y-3">
      <div className="flex items-center justify-between gap-3 text-xs">
        <p>
          <span className="text-primary/60">{accountType === "brand" ? "Brand wallet" : "Wallet"}:</span>{" "}
          <span className="text-foreground font-bold">{formatRupees(walletCoins ?? 0)}</span>
        </p>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowHistory((v) => !v)}
            className="px-3 py-1.5 rounded-xl text-primary/70 hover:text-primary hover:bg-primary/10 font-bold transition-colors cursor-pointer"
          >
            {showHistory ? "Hide history" : "View history"}
          </button>
          {!open && (
            <button
              onClick={() => setOpen(true)}
              className="px-3 py-1.5 rounded-xl bg-primary/10 hover:bg-primary/20 text-primary font-bold transition-colors cursor-pointer"
            >
              + Add wallet balance
            </button>
          )}
        </div>
      </div>

      {open && (
        <div className="flex flex-col sm:flex-row gap-2">
          <div className="relative sm:w-40">
            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-primary/60">₹</span>
            <input
              type="number"
              min="0"
              step="0.01"
              inputMode="decimal"
              placeholder="Amount"
              value={rupees}
              onChange={(e) => setRupees(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && submit()}
              autoFocus
              className="w-full pl-7 pr-3 py-2 text-xs bg-background border border-primary/20 rounded-xl text-foreground placeholder-primary/40 outline-none focus:border-primary/50"
            />
          </div>
          <input
            type="text"
            placeholder="Reason (shown in their wallet history, optional)"
            value={note}
            maxLength={200}
            onChange={(e) => setNote(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && submit()}
            className="flex-1 px-3 py-2 text-xs bg-background border border-primary/20 rounded-xl text-foreground placeholder-primary/40 outline-none focus:border-primary/50"
          />
          <div className="flex gap-2">
            <button
              disabled={!valid || saving}
              onClick={submit}
              className="flex-1 sm:flex-none px-4 py-2 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
            >
              {saving ? "Adding…" : "Add"}
            </button>
            <button
              disabled={saving}
              onClick={() => { setOpen(false); setRupees(""); setNote(""); }}
              className="flex-1 sm:flex-none px-4 py-2 rounded-xl bg-primary/10 hover:bg-primary/20 text-primary text-xs font-bold transition-colors cursor-pointer disabled:opacity-50"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {showHistory && (
        <div className="rounded-xl border border-primary/10 bg-background/60 overflow-hidden">
          {history.isLoading ? (
            <p className="p-3 text-xs text-primary/50">Loading transactions…</p>
          ) : history.isError ? (
            <p className="p-3 text-xs text-destructive">{(history.error as Error)?.message || "Failed to load transactions"}</p>
          ) : !history.data?.length ? (
            <p className="p-3 text-xs text-primary/50">No transactions yet.</p>
          ) : (
            <ul className="max-h-64 overflow-y-auto divide-y divide-primary/10">
              {history.data.map((tx) => (
                <li key={tx.id} className="flex items-center justify-between gap-3 px-3 py-2 text-xs">
                  <div className="min-w-0">
                    <p className="text-foreground font-semibold truncate">{tx.description || tx.transactionType.replace(/_/g, " ")}</p>
                    <p className="text-[11px] text-primary/50">
                      {new Date(tx.createdAt).toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true })}
                      {tx.status !== "completed" && <span className="ml-2 capitalize">· {tx.status}</span>}
                    </p>
                  </div>
                  <span className={`shrink-0 font-bold ${tx.type === "credit" ? "text-emerald-600" : "text-primary"}`}>
                    {tx.type === "credit" ? "+" : "−"}{formatRupees(tx.amount)}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </div>
  );
}

type WalletTx = {
  id: string;
  amount: number;
  type: "credit" | "debit";
  transactionType: string;
  description: string | null;
  status: string;
  createdAt: string;
};
