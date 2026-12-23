import test from "node:test";
import assert from "node:assert/strict";
import { FAULTS, runPipeline, verdict } from "../../lib/engine.js";
import { decideView, exampleView, peopleToSkip } from "./result.ts";

test("people to skip is read from the overlap evidence for every fault", () => {
  for (const { id } of FAULTS) {
    const result = runPipeline({ fault: id });
    const [first, second] = result.segments;
    const skip = peopleToSkip(result);
    assert.ok(skip >= Math.max(first.size, second.size), id);
    assert.ok(skip <= first.size + second.size, id);
  }
});

test("example runs keep the engine's own verdict", () => {
  for (const { id } of FAULTS)
    for (const signed of [true, false]) {
      const result = runPipeline({ fault: id });
      assert.equal(decideView(exampleView(result), signed), verdict(result, signed), id);
    }
});
