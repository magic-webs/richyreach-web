import { useState } from "react";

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
        {!open && (
          <button
            onClick={() => setOpen(true)}
            className="px-3 py-1.5 rounded-xl bg-primary/10 hover:bg-primary/20 text-primary font-bold transition-colors cursor-pointer"
          >
            + Add wallet balance
          </button>
        )}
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
    </div>
  );
}
