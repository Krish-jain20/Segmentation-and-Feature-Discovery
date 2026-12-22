import type { ReactNode } from "react";
import { FAULTS, type FaultId } from "@engine";
import { cn } from "@/lib/utils";

const envelope = <path d="M4 9h36v23H4zM4 9l18 13L40 9" />;

/** One envelope, spoiled seven ways. */
const DRAWINGS: Record<FaultId, ReactNode> = {
  none: envelope,
  leak: (
    <>
      <path d="M4 17v17h36V17M4 17l18 11 18-11" />
      <path d="M9 20V4h26v16M15 10h14M15 15h9" />
    </>
  ),
  codes: (
    <>
      <path d="M4 9h36v23H4z" />
      <text x="22" y="25.5" textAnchor="middle" fill="currentColor" stroke="none" fontSize="13" className="font-mono">
        999
      </text>
    </>
  ),
  copies: (
    <>
      <path d="M4 15h28v18H4zM4 15l14 10 14-10" />
      <path d="M9 11V9.500h28V28h-1.500M14 6V4h28v18.500h-1.500" />
    </>
  ),
  unstable: (
    <>
      <path d="M4 9h36v23H4zM4 32l18-13 18 13" />
    </>
  ),
  typo: (
    <>
      <path d="M4 9h36v23H4zM10 16h16M10 25h10" />
      <path d="M8 19.500 28 12.500" />
      <path d="M31 14h4v5h-4z" />
    </>
  ),
  noise: <path strokeDasharray="2.500 4" d="M4 9h36v23H4zM4 9l18 13L40 9" />,
};

export function FaultDrawing({ id, className }: { id: FaultId; className?: string }) {
  return (
    <svg
      viewBox="2 2 42 34"
      aria-hidden
      className={cn("shrink-0", className)}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      {DRAWINGS[id]}
    </svg>
  );
}

export function FaultPicker({ value, onChange }: { value: FaultId; onChange: (id: FaultId) => void }) {
  return (
    <fieldset>
      <legend className="mb-3 font-display text-xl font-medium tracking-[-0.015em]">What should go wrong?</legend>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
        {FAULTS.map((f) => (
          <label
            key={f.id}
            className="group relative flex min-h-[5.5rem] cursor-pointer flex-col justify-between gap-3 rounded-2xl bg-raised p-3.5 leading-[1.2] text-balance transition-colors duration-150 ease-post hover:bg-ink/8 has-checked:bg-ink has-checked:text-page has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-ink max-lg:first:col-span-2 lg:min-h-[7.25rem]"
          >
            <input
              type="radio"
              name="fault"
              value={f.id}
              checked={value === f.id}
              onChange={() => onChange(f.id)}
              className="absolute inset-0 cursor-pointer opacity-0"
            />
            <FaultDrawing id={f.id} className="h-8 w-10 transition-transform duration-300 ease-post group-hover:-translate-y-0.5 group-hover:-rotate-6 group-has-checked:-translate-y-0.5" />
            {f.label}
          </label>
        ))}
      </div>
    </fieldset>
  );
}
