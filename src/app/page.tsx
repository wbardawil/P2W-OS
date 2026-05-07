import Link from "next/link";

export default function Landing() {
  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-4xl font-bold tracking-tight">Stop playing to play. Start playing to win.</h1>
      <p className="mt-4 text-lg text-slate-600">
        P2W OS turns Lafley & Martin's <em>Playing to Win</em> into a living workspace: define the
        five cascade choices, log "what would have to be true" hypotheses, run skeptic-led tests,
        and get a Claude-powered coach that holds you to the framework.
      </p>
      <p className="mt-2 text-sm text-slate-500">
        Built for industry-agnostic leadership teams in the $10M–$150M revenue band.
      </p>
      <div className="mt-8 flex gap-3">
        <Link href="/signup" className="btn-primary">Create your first strategy</Link>
        <Link href="/signin" className="btn-ghost">Sign in</Link>
      </div>

      <div className="mt-12 grid gap-4 sm:grid-cols-2">
        {[
          ["Choice Cascade", "Five linked boxes: Aspiration, Where to Play, How to Win, Capabilities, Management Systems."],
          ["Reverse Engineering", "Generate Happy Stories. List what would have to be true across the 7 RE categories."],
          ["Skeptic-led tests", "Guerrilla / Small-scale / Definitive. The skeptic sets the bar."],
          ["AI Coach", "Claude Sonnet 4.6 with the framework cached. Forces trade-offs, flags vacuums."],
        ].map(([t, d]) => (
          <div key={t} className="card p-5">
            <div className="text-sm font-semibold">{t}</div>
            <p className="mt-1 text-sm text-slate-600">{d}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
