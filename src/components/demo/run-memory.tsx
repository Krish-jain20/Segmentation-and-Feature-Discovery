"use client";

import ReceiptPrinter from "@/components/third-party/receipt-printer";
import { useRun } from "@/components/run-provider";
import { percent, times, whole } from "@/lib/result";

const COLUMNS = ["Run", "Planted fault", "Base rate", "Best lift", "Against last run", "Verdict"];
const cell = "py-3 pr-4 align-top max-sm:grid max-sm:grid-cols-[8.5rem_minmax(0,1fr)] max-sm:py-1 max-sm:pr-0 max-sm:before:text-sm max-sm:before:text-ink-2 max-sm:before:content-[attr(data-label)]";

export function RunMemory() {
  const { log } = useRun();
  const latest = log[0];
  const { result } = latest;
  const failed = result.checks.filter((c) => !c.passed).length;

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
              {COLUMNS.map((c) => (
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
                  <td data-label="Planted fault" className={cell}>{entry.label}</td>
                  <td data-label="Base rate" className={`${cell} font-mono text-[0.9375rem]`}>{percent(entry.result.baseRate)}</td>
                  <td data-label="Best lift" className={`${cell} font-mono text-[0.9375rem]`}>
                    {entry.result.segments[0] ? times(entry.result.segments[0].lift) : "None"}
                  </td>
                  <td data-label="Against last run" className={cell}>
                    {entry.same === null ? "First run" : `${entry.same} of ${entry.result.segments.length} rules the same`}
                  </td>
                  <td data-label="Verdict" className={cell}>{entry.verdict}</td>
                </tr>
              ))}
          </tbody>
        </table>
      </div>
      <ReceiptPrinter key={latest.n} label={`Receipt for run ${latest.n}`} title={`Run ${latest.n}`}>
        <div className="px-5 pt-7 pb-8 font-mono text-[0.8125rem] leading-[1.35rem]">
          <p className="font-sans text-base font-medium">Segment Discovery</p>
          <Rule />
          <Line name="Random seed" value={result.seed} />
          <Line name="People" value={whole(result.people)} />
          <Line name="Base rate" value={percent(result.baseRate)} />
          <Line name="Rules tested" value={whole(result.rulesTested)} />
          <Line name="Beat chance" value={`${100 - result.shufflesThatMatched} of 100`} />
          <Line name="Checks failed" value={failed} />
          <Rule />
          <p className="font-sans text-base font-medium">{latest.verdict}</p>
          <p className="mt-1 font-sans text-sm text-[#4a545e]">Made-up records.</p>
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
