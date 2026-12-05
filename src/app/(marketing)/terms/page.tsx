import type { Metadata } from "next";

export const metadata: Metadata = { title: "Terms" };

export default function TermsPage() {
  return (
    <div className="wrap narrow section">
      <p className="kicker">Terms</p>
      <h1>Use the desk for calls you are allowed to keep.</h1>
      <p>You are responsible for the transcripts you paste. Do not upload a conversation you do not have a right to store. Callstead does not place calls, join meetings, or pull recordings from a dialer.</p>
      <p>Scores are a count of talk tracks whose phrases appear in the text. A high score means the phrases were present. It is not a forecast of whether the deal will close, and it is not legal, financial, or employment advice.</p>
      <p>Managers can read calls across the floor. Reps see the calls they own. Administrators can remove accounts that no longer belong on the desk. Built-in roles cannot be deleted, and the workspace keeps at least one administrator.</p>
      <p>The service is provided as the software running in your environment. SQLite is a single file. Take a copy of that file if you need a backup.</p>
    </div>
  );
}
