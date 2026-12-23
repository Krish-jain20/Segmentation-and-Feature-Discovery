"use client";

import { TESTS, type TestId } from "@engine";
import { useRun } from "@/components/run-provider";
import { PLANT } from "@/lib/result";
import { cn } from "@/lib/utils";

type Label = "Fail" | "Waiting" | "Not checked" | "Pass";
const ORDER: Label[] = ["Fail", "Waiting", "Not checked", "Pass"];
const LABELS = { fail: "Fail", skipped: "Not checked", pass: "Pass" } as const;

export function Checks() {
  const { mode, view, own, result, signedOff, running } = useRun();
  const rows: { id: TestId; status: Label; evidence: string }[] = view!.checks.map((c) => ({
    id: c.id,
    status: LABELS[c.status],
    evidence: c.evidence,
  }));
  const sensitive = mode === "own" ? own.view!.sensitive : [];
  rows.push({
    id: "fair",
    status: signedOff ? "Pass" : "Waiting",
    evidence: signedOff
      ? "Signed off by a person."
      : `Waiting for a person. Software can’t clear this one.${sensitive.length ? ` Look hard at ${sensitive.map((s) => `“${s}”`).join(", ")}.` : ""}`,
  });
  // Failures first, and among them the one the planted mistake was meant to trip.
  const planted = (id: TestId) => (mode === "example" && PLANT[id] === result.fault ? 0 : 1);
  rows.sort((a, b) => ORDER.indexOf(a.status) - ORDER.indexOf(b.status) || (a.status === "Fail" ? planted(a.id) - planted(b.id) : 0));

  return (
    <section aria-labelledby="checks-title" className={cn("transition-opacity duration-300", running && "opacity-40")}>
      <h2 id="checks-title" className="text-[1.875rem] leading-tight tracking-[-0.025em]">
        What the reviewer tried to break
      </h2>
      <ul className="mt-4">
        {rows.map((row) => (
          <li
            // A row whose status changed is a new row, so it arrives where it now belongs.
            key={`${row.id} ${row.status}`}
            className={cn(
              "arrive grid grid-cols-[5.5rem_minmax(0,1fr)] gap-x-2 border-t border-rule py-2.5",
              row.status === "Fail" && "-mx-4 rounded-xl border-transparent bg-red px-4 py-3.5 text-on-red",
            )}
          >
            <span
              className={cn(
                "text-[0.9375rem]",
                row.status === "Pass" || row.status === "Not checked" ? "text-ink-2" : "font-medium",
              )}
            >
              {row.status}
            </span>
            <span>
              {TESTS.find((t) => t.id === row.id)!.name}
              <span className={cn("block text-sm [overflow-wrap:anywhere] leading-normal", row.status !== "Fail" && "text-ink-2")}>{row.evidence}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
