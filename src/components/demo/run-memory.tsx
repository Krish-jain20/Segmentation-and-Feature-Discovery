"use client";

import ReceiptPrinter from "@/components/third-party/receipt-printer";
import { useRun } from "@/components/run-provider";
import { percent, times, whole } from "@/lib/result";

const columns = (own: boolean) => ["Run", own ? "What changed" : "Planted fault", "Base rate", own ? "Top lift" : "Best lift", "Against last run", "Verdict"];
const cell = "py-3 pr-4 align-top max-sm:grid max-sm:grid-cols-[8.5rem_minmax(0,1fr)] max-sm:py-1 max-sm:pr-0 max-sm:before:text-sm max-sm:before:text-ink-2 max-sm:before:content-[attr(data-label)]";

export function RunMemory() {
  const { mode, log } = useRun();
  const own = mode === "own";
  const latest = log[0];
  const { view } = latest;
  const failed = view.checks.filter((c) => c.status === "fail").length;
  const names = columns(own);

  return (
    <section aria-labelledby="memory-title" className="mt-20 grid items-start gap-x-14 gap-y-10 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div>
        <h2 id="memory-title" className="text-[1.875rem] leading-tight tracking-[-0.025em]">
          Run memory
        </h2>
        <p className="mt-3 max-w-[60ch] leading-normal text-pretty text-ink-2">
          The skill reads its past runs before it starts, so it can say what changed. This is the log for your visit.
        </p>
        <table className="mt-5 w-full text-left max-sm:block">
          <thead className="max-sm:sr-only">
            <tr>
              {names.map((c) => (
                <th key={c} scope="col" className="pr-4 pb-2 text-sm font-normal text-ink-2">
                  {c}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="max-sm:block">
              {log.map((entry) => (
                <tr
                  key={entry.n}
                  className="arrive border-t border-rule max-sm:block max-sm:py-3"
                >
                  <td data-label="Run" className={cell}>{entry.n}</td>
                  <td data-label={names[1]} className={`${cell} [overflow-wrap:anywhere]`}>{entry.label}</td>
                  <td data-label="Base rate" className={`${cell} font-mono text-[0.9375rem]`}>{percent(entry.view.baseRate)}</td>
                  <td data-label={names[3]} className={`${cell} font-mono text-[0.9375rem]`}>
                    {entry.view.segments[0] ? times(entry.view.segments[0].lift) : "None"}
                  </td>
                  <td data-label="Against last run" className={cell}>
                    {entry.same === null ? "First run" : entry.view.segments.length ? `${entry.same} of ${entry.view.segments.length} rules the same` : "No rules to compare"}
                  </td>
                  <td data-label="Verdict" className={cell}>{entry.verdict}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
      <ReceiptPrinter key={`${mode} ${latest.n}`} label={`Receipt for run ${latest.n}`} title={`Run ${latest.n}`}>
        <div className="px-5 pt-7 pb-8 font-mono text-[0.8125rem] leading-[1.35rem]">
          <p className="font-sans text-base font-medium">Segment Discovery</p>
          <Rule />
          {latest.seed !== undefined && <Line name="Random seed" value={latest.seed} />}
          <Line name="People" value={whole(view.people)} />
          <Line name="Base rate" value={percent(view.baseRate)} />
          <Line name="Rules tested" value={whole(view.rulesTested)} />
          <Line name="Beat chance" value={view.shuffles ? `${view.shuffles - view.shufflesThatMatched} of ${view.shuffles}` : "Not tested"} />
          <Line name="Checks failed" value={failed} />
          <Rule />
          <p className="font-sans text-base font-medium">{latest.verdict}</p>
          <p className="mt-1 font-sans text-sm text-[#4a545e]">{own ? "Your file. Nothing was uploaded." : "Made-up records."}</p>
        </div>
      </ReceiptPrinter>
    </section>
  );
}

const Rule = () => <hr className="my-2.5 border-t-2 border-dotted border-black/25" />;

function Line({ name, value }: { name: string; value: string | number }) {
  return (
    <p className="flex justify-between gap-3">
      <span>{name}</span>
      <span>{value}</span>
    </p>
  );
}
