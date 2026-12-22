/** The back of a postcard: message on the left, address lines on the right. */
export function Footer() {
  return (
    <footer className="shell pb-10">
      <div className="rise grid rounded-[1.75rem] bg-raised p-7 sm:p-12 lg:grid-cols-2">
        <p className="max-w-[46ch] text-lg leading-[1.6] text-pretty max-lg:pb-9 lg:pr-12">
          A personal portfolio demo by Krish Jain, based on work from an AI engineering internship at Zenon Analytics,
          June to July 2026. Not an official company page.
        </p>
        <ul className="border-ink/20 font-display text-[clamp(1.625rem,3vw,2.5rem)] leading-none font-medium tracking-[-0.03em] max-lg:border-t max-lg:pt-3 lg:border-l lg:pl-12">
          {[
            ["GitHub", "https://github.com/Krish-jain20"],
            ["LinkedIn", "https://linkedin.com/in/krish-jain-a44477284"],
          ].map(([name, href]) => (
            <li key={name}>
              <a href={href} className="group flex items-end justify-between border-b border-ink/20 pt-7 pb-3.5">
                {name}
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden
                  className="size-7 transition-transform duration-300 ease-post group-hover:translate-x-1 group-hover:-translate-y-1"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path d="M6 18 18 6M8 6h10v10" />
                </svg>
              </a>
            </li>
          ))}
        </ul>
      </div>
    </footer>
  );
}
