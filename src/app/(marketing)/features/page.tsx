import type { Metadata } from "next";
import { SEED_TRACKS } from "@/lib/samples";

export const metadata: Metadata = { title: "Features" };

export default function FeaturesPage() {
  return (
    <div className="wrap section">
      <p className="kicker">How scoring works</p>
      <h1>Five tracks, one number.</h1>
      <p className="lede">
        Each talk track has a label and a list of phrases. If any phrase appears in the transcript, the track is present and the matching line is kept as the excerpt. The score is the count of present tracks divided by the number of tracks, multiplied by 100.
      </p>
      <div className="grid-2">
        {SEED_TRACKS.map((track) => (
          <article className="card" key={track.code}>
            <h2>{track.label}</h2>
            <p className="muted">Phrases the coach listens for:</p>
            <ul>
              {track.keywords.split("\n").map((keyword) => <li key={keyword}>{keyword}</li>)}
            </ul>
          </article>
        ))}
        <article className="card">
          <h2>The summary</h2>
          <p>A substantive line has at least twelve characters after a speaker label such as Rep: or Maya Chen:. The summary starts with the first of those lines, ends with the last, then lists each hit with its excerpt and names every missing track.</p>
        </article>
      </div>
      <section className="section">
        <h2>What this desk does not do</h2>
        <ul>
          <li>It does not place or record calls.</li>
          <li>It does not accept audio files or run speech to text.</li>
          <li>It does not call a paid model. Keywords live in the database and can be edited by a manager.</li>
          <li>A feature flag named coachEnabled turns scoring off without deleting the transcripts.</li>
        </ul>
      </section>
    </div>
  );
}
