import { decode, FileProblem, parseCsv, type Table } from "./csv.ts";
import { runOwn } from "./engine.ts";
import { profileTable } from "./profile.ts";
import type { OwnSpec, OwnView, Profile } from "./types.ts";
import type { StageId } from "@engine";

export type ToWorker = { kind: "load"; id: number; file: Blob } | { kind: "run"; id: number; spec: OwnSpec };
export type FromWorker =
  | { kind: "profile"; id: number; profile: Profile }
  | { kind: "stage"; id: number; stage: StageId; summary: string }
  | { kind: "result"; id: number; view: OwnView }
  | { kind: "problem"; id: number; message: string };

let table: Table | null = null;
let profile: Profile | null = null;
let latest = 0;
const post = (message: FromWorker) => postMessage(message);
const pause = () => new Promise((resolve) => setTimeout(resolve));

addEventListener("message", async ({ data }: MessageEvent<ToWorker>) => {
  const { id } = data;
  latest = id;
  try {
    if (data.kind === "load") {
      table = null;
      const read = parseCsv(decode(new Uint8Array(await data.file.arrayBuffer())));
      const found = profileTable(read);
      if (id !== latest) return;
      table = read;
      profile = found;
      post({ kind: "profile", id, profile });
      return;
    }
    const steps = runOwn(table!, data.spec, profile!);
    let rested = performance.now();
    for (;;) {
      const step = steps.next();
      if (step.done) return post({ kind: "result", id, view: step.value });
      if (step.value) post({ kind: "stage", id, ...step.value });
      // Look up now and then, in case the visitor has already asked for something else.
      if (performance.now() - rested > 60) {
        await pause();
        if (id !== latest) return;
        rested = performance.now();
      }
    }
  } catch (error) {
    const message = error instanceof FileProblem ? error.message : "Something went wrong while reading that file. Try saving it as CSV again.";
    post({ kind: "problem", id, message });
  }
});
