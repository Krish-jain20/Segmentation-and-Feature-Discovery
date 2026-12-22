"use client";

import { TESTS, type TestId } from "@engine";
import { useRun } from "@/components/run-provider";
import { PLANT } from "@/lib/result";
import { cn } from "@/lib/utils";

type Status = "Fail" | "Waiting" | "Pass";
const ORDER: Status[] = ["Fail", "Waiting", "Pass"];

export function Checks() {
  const { result, signedOff, running } = useRun();
  const rows: { id: TestId; status: Status; evidence: string }[] = result.checks.map((c) => ({
    id: c.id,
    status: c.passed ? "Pass" : "Fail",
    evidence: c.evidence,
  }));
  rows.push({
    id: "fair",
    status: signedOff ? "Pass" : "Waiting",
    evidence: signedOff ? "Signed off by a person." : "Waiting for a person. Software can’t clear this one.",
  });
  // Failures first, and among them the one the planted mistake was meant to trip.
  const planted = (id: TestId) => (PLANT[id] === result.fault ? 0 : 1);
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
              "arrive grid grid-cols-[4.75rem_minmax(0,1fr)] border-t border-rule py-2.5",
              row.status === "Fail" && "-mx-4 rounded-xl border-transparent bg-red px-4 py-3.5 text-on-red",
            )}
          >
            <span
              className={cn(
                "text-[0.9375rem]",
                row.status !== "Pass" && "font-medium",
                row.status === "Pass" && "text-ink-2",
              )}
            >
              {row.status}
            </span>
            <span>
              {TESTS.find((t) => t.id === row.id)!.name}
              <span className={cn("block text-sm leading-normal", row.status !== "Fail" && "text-ink-2")}>{row.evidence}</span>
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}
