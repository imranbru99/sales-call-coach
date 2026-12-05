import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { coachTranscript } from "@/lib/coach";
import { SEED_TRACKS, STRONG_TRANSCRIPT } from "@/lib/samples";
import { money, parseFeatures } from "@/lib/format";

export default async function HomePage() {
  const preview = coachTranscript(
    STRONG_TRANSCRIPT,
    SEED_TRACKS.map((track) => ({ ...track, id: track.code })),
  );
  const [plans, quotes] = await Promise.all([
    prisma.pricingPlan.findMany({ where: { active: true }, orderBy: { sortOrder: "asc" } }),
    prisma.testimonial.findMany({ where: { published: true }, orderBy: { createdAt: "asc" }, take: 3 }),
  ]);

  return (
    <>
      <section className="wrap hero">
        <div>
          <p className="kicker">Sales call coach</p>
          <h1>Score the talk track before the next call.</h1>
          <p className="lede">
            Paste the transcript you already have. Callstead marks discovery, next step, budget, timeline, and competitor, then writes a short summary from the first substantive line, the last one, and the hits.
          </p>
          <div className="cluster">
            <Link className="btn btn-primary" href="/register">Open a rep desk</Link>
            <Link className="btn btn-secondary" href="/features">See the five tracks</Link>
          </div>
        </div>
        <aside className="card">
          <p className="kicker">Northwind sample</p>
          <p className="score-figure" data-tone="good"><b>{preview.score}</b><span>out of 100</span></p>
          <p className="muted">{preview.present} of {preview.total} tracks present. Score is present tracks divided by track count, times 100.</p>
          <ul className="hit-list">
            {preview.hits.map((hit) => (
              <li key={hit.code} className="cluster" style={{ justifyContent: "space-between" }}>
                <span>{hit.label}</span>
                <span className={hit.present ? "badge badge-present" : "badge badge-missing"}>{hit.present ? "Present" : "Missing"}</span>
              </li>
            ))}
          </ul>
        </aside>
      </section>
      <section className="wrap section">
        <div className="grid-3">
          <article className="card">
            <h2>Paste, do not dial</h2>
            <p>There is no dialer and no audio upload. The rep brings the transcript. The coach reads the words that are already on the page.</p>
          </article>
          <article className="card">
            <h2>A summary with a spine</h2>
            <p>The summary keeps the opening line, the closing line, and a quote for each track that landed. Missing tracks are named, not smoothed over.</p>
          </article>
          <article className="card">
            <h2>Action items stay owned</h2>
            <p>After the score, the rep saves the next step with a due date and a status. Managers can export the list when the week needs a sweep.</p>
          </article>
        </div>
      </section>
      <section className="wrap section">
        <h2>What teams say after a month on the desk</h2>
        <div className="grid-3">
          {quotes.map((quote) => (
            <blockquote className="card" key={quote.id}>
              <p>{quote.quote}</p>
              <footer className="muted">{quote.author}, {quote.role} at {quote.company}</footer>
            </blockquote>
          ))}
        </div>
      </section>
      <section className="wrap section">
        <h2>Plans</h2>
        <div className="grid-3">
          {plans.map((plan) => (
            <article className="card" key={plan.id}>
              <h3>{plan.name}</h3>
              <p className="serif" style={{ fontSize: "2rem", margin: "0.2rem 0" }}>{money(plan.priceCents)}<span className="muted" style={{ fontSize: "1rem" }}> / {plan.interval}</span></p>
              <p>{plan.description}</p>
              <ul>
                {parseFeatures(plan.features).map((feature) => <li key={feature}>{feature}</li>)}
              </ul>
            </article>
          ))}
        </div>
        <p><Link href="/pricing">Compare plans</Link></p>
      </section>
    </>
  );
}
