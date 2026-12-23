import { TESTS, type Verdict } from "@engine";
import type { OwnView } from "./types";

const LABELS = { pass: "PASS", fail: "FAIL", skipped: "NOT CHECKED" };

/** Saves the report as a text file, with the verdict and every check added underneath. */
export function download(view: OwnView, fileName: string, verdict: Verdict, line: string) {
  const text = [
    "SEGMENT DISCOVERY REPORT",
    `File: ${fileName}`,
    `Verdict: ${verdict}. ${line}`,
    "",
    view.report,
    "",
    "CHECKS",
    ...view.checks.map((c) => `${LABELS[c.status]}  ${TESTS.find((t) => t.id === c.id)!.name}. ${c.evidence}`),
    "",
    "BEFORE YOU USE THIS",
    "This is a simplified demo that ran in a browser. It shows who responds, not why.",
    "Don’t use it for lending, hiring, housing or insurance decisions.",
    "Try any change on a small random group first, and compare.",
    "",
  ].join("\r\n");
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob(["\uFEFF", text.replace(/\r?\n/g, "\r\n")], { type: "text/plain" }));
  link.download = `${fileName.replace(/\.[^.]*$/, "")}-report.txt`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}
