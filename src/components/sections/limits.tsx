import { Heading } from "./heading";

export function Limits() {
  return (
    <section id="limits" className="border-t border-rule">
      <div className="shell grid gap-x-16 gap-y-10 py-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:py-32">
        <Heading className="max-w-[11ch] lg:sticky lg:top-24 lg:self-start">What this demo is, and isn’t</Heading>
        <div className="max-w-[60ch] space-y-7 text-xl leading-[1.6] text-pretty">
          <p className="rise">
            In the example, all 60,000 records are made up in your browser. Two low-response groups are planted on purpose, so there is a
            right answer to find. No client name, data or result appears here.
          </p>
          <p className="rise">
            The page is a JavaScript version of the Python pipeline, and no AI model runs in it. The methods are
            simplified: equal-sized bands in place of decision trees, every combination in place of a beam search, and
            exact SHAP values from a simpler additive model in place of boosted trees.
          </p>
          <p className="rise">
            In the original, the reviewer is Claude following written instructions. Here its checks are fixed rules. The
            chance test can still be fooled by about one patternless dataset in twenty.
          </p>
          <p className="rise">
            If you add your own file, it is read inside this page. It is never uploaded, and it is gone when you close or
            reload. The search tests rules of up to three traits, or two in very wide files, and only shows groups that beat
            shuffled data. It can miss a real group, and it can’t say why people respond. Don’t use it for decisions about
            lending, hiring, housing or insurance.
          </p>
          <p className="rise">
            Nothing here replaces a compliance team, or a live test that keeps mailing a small control group.
          </p>
        </div>
      </div>
    </section>
  );
}
