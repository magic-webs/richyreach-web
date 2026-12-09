/** When the profile was submitted, in the admin's local time, e.g. "9 Dec 2026, 1:22 pm". */
export function SubmittedAt({ value }: { value?: string | number | null }) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return (
    <p className="text-[11px] text-primary/50 mt-0.5" title={date.toISOString()}>
      Submitted {date.toLocaleString("en-IN", { day: "numeric", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", hour12: true })}
    </p>
  );
}
