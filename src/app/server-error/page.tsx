import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Server error", robots: { index: false, follow: false } };

export default function ServerErrorPage() {
  return (
    <main id="main" className="narrow section">
      <p className="kicker">500</p>
      <h1>The desk hit an error.</h1>
      <p className="lede">
        This is the designed stop for a failed render. If a live page throws, the same kind of message appears with a retry button.
      </p>
      <Link className="btn btn-primary" href="/">Back home</Link>
    </main>
  );
}
