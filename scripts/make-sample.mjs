// Writes public/sample-gym-offer.csv: made-up people, with two groups and one bad column planted on purpose.
// Run it with: node scripts/make-sample.mjs
import { writeFileSync } from "node:fs";

let a = 7;
const random = () => {
  a = (a + 0x6d2b79f5) | 0;
  let t = Math.imul(a ^ (a >>> 15), 1 | a);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
const normal = () => Math.sqrt(-2 * Math.log(1 - random())) * Math.cos(2 * Math.PI * random());
const clamp = (x, low, high) => Math.round(Math.max(low, Math.min(high, x)));
const pick = (options) => {
  let r = random();
  return options.find(([, share]) => (r -= share) < 0)?.[0] ?? options[0][0];
};

const PEOPLE = 24_000;
const DATES = ["2026-02-02", "2026-03-02", "2026-04-06", "2026-05-04"];
const lines = ["person,mail_date,past_visits,months_since_visit,distance_km,past_plan,opened_last_email,household_size,offer_code_used,joined"];
for (let i = 0; i < PEOPLE; i++) {
  const visits = clamp(Math.exp(2.3 + 0.8 * normal()), 0, 150);
  const months = clamp(Math.exp(2 + 0.7 * normal()), 1, 60);
  const distance = clamp(Math.exp(1.7 + 0.7 * normal()), 1, 60);
  const plan = pick([["Monthly", 0.45], ["Off-peak", 0.25], ["Annual", 0.2], ["Day pass", 0.1]]);
  const opened = random() < 0.35;
  let chance = 0.07;
  if (distance >= 7 && !opened) chance = 0.018;
  if (plan === "Off-peak" && visits >= 12) chance = 0.17;
  const joined = random() < chance;
  lines.push(
    [
      `P${100000 + i}`,
      DATES[i % 4],
      random() < 0.03 ? "" : visits,
      months,
      random() < 0.05 ? 999 : distance,
      plan,
      opened ? "yes" : "no",
      pick([[1, 0.3], [2, 0.35], [3, 0.2], [4, 0.15]]),
      joined ? pick([["SPRING", 0.6], ["FRIEND", 0.4]]) : "",
      joined ? "yes" : "no",
    ].join(","),
  );
}
writeFileSync(new URL("../public/sample-gym-offer.csv", import.meta.url), lines.join("\n") + "\n");
