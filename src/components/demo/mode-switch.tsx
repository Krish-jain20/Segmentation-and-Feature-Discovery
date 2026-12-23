import type { Mode } from "@/components/run-provider";
import { cn } from "@/lib/utils";

const MODES: [Mode, string][] = [
  ["example", "Example data"],
  ["own", "Your data"],
];

export function ModeSwitch({ value, onChange }: { value: Mode; onChange: (mode: Mode) => void }) {
  return (
    <fieldset className="relative grid w-full max-w-[21rem] grid-cols-2 rounded-2xl bg-ink/8 p-1">
      <legend className="sr-only">Which data should it use?</legend>
      <i
        aria-hidden
        className={cn(
          "absolute inset-y-1 left-1 w-[calc(50%-0.25rem)] rounded-xl bg-raised transition-transform duration-300 ease-post motion-reduce:transition-none",
          value === "own" && "translate-x-full",
        )}
      />
      {MODES.map(([id, label]) => (
        <label
          key={id}
          className="relative flex min-h-11 cursor-pointer items-center justify-center rounded-xl font-medium has-focus-visible:outline-2 has-focus-visible:outline-offset-3 has-focus-visible:outline-ink"
        >
          <input
            type="radio"
            name="mode"
            value={id}
            checked={value === id}
            onChange={() => onChange(id)}
            className="absolute inset-0 cursor-pointer opacity-0"
          />
          {label}
        </label>
      ))}
    </fieldset>
  );
}
