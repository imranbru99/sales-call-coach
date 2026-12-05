"use client";

export default function ErrorPage({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main id="main" className="narrow section">
      <p className="kicker">Something broke</p>
      <h1>This page could not finish loading.</h1>
      <p className="lede">{error.message || "Try again, or return to the desk and open the call from the list."}</p>
      <button className="btn btn-primary" type="button" onClick={() => reset()}>Try again</button>
    </main>
  );
}
