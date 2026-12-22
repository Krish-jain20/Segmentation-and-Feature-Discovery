import { runPipeline, type RunOptions } from "@engine";

addEventListener("message", (event: MessageEvent<RunOptions>) => {
  const result = runPipeline(event.data, (stage, summary) => postMessage({ stage, summary }));
  postMessage({ result });
});
