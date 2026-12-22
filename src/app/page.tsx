import { runPipeline, type StageId } from "@engine";
import { Demo } from "@/components/demo/demo";
import { RunProvider } from "@/components/run-provider";
import { Footer } from "@/components/sections/footer";
import { How } from "@/components/sections/how";
import { Limits } from "@/components/sections/limits";
import { Problem } from "@/components/sections/problem";
import { Project } from "@/components/sections/project";
import { Spec } from "@/components/sections/spec";
import { Tests } from "@/components/sections/tests";

const links = [
  ["#problem", "Problem"],
  ["#how", "How it works"],
  ["#tests", "Tests"],
  ["#limits", "Limits"],
];

// A finished clean run, computed at build time, so nobody lands on an empty demo.
const summaries = {} as Record<StageId, string>;
const cleanRun = runPipeline({}, (id, summary) => {
  summaries[id] = summary;
});

export default function Page() {
  return (
    <RunProvider initial={{ result: cleanRun, summaries }}>
      <a
        href="#demo"
        className="sr-only focus:not-sr-only focus:absolute focus:top-3 focus:left-3 focus:z-10 focus:rounded-xl focus:bg-ink focus:px-5 focus:py-3 focus:text-page"
      >
        Skip to the demo
      </a>
      <header className="shell flex flex-wrap items-center gap-x-7 pt-3">
        <span className="mr-auto py-2.5 font-medium">Krish Jain</span>
        <nav aria-label="Main" className="flex flex-wrap gap-x-6">
          {links.map(([href, label]) => (
            <a key={href} href={href} className="py-2.5 text-ink-2 transition-colors duration-150 hover:text-ink">
              {label}
            </a>
          ))}
        </nav>
      </header>
      <main>
        <Demo />
        <Problem />
        <How />
        <Tests />
        <Project />
        <Spec />
        <Limits />
      </main>
      <Footer />
    </RunProvider>
  );
}
