import type { Metadata } from "next";

export const metadata: Metadata = { title: "About" };

export default function AboutPage() {
  return (
    <div className="wrap narrow section">
      <p className="kicker">About Callstead</p>
      <h1>A desk for the hour after the call.</h1>
      <p>
        Reps leave a call with a transcript and a fuzzy sense of whether they asked for budget. Managers hear about the deal in a standup and still cannot tell which tracks were skipped. Callstead is the page between those two moments.
      </p>
      <p>
        A rep pastes the transcript, names the account, and saves the call. The coach scores the talk tracks that are present and writes a summary a manager can read in under a minute. The rep then saves the action items that the conversation actually produced.
      </p>
      <p>
        Three roles share the desk. Reps work their own calls. Managers review the floor, run the job queue, and keep the journal, without changing roles or deleting accounts. Administrators assign roles, remove users, and hold the audit log.
      </p>
      <p>
        The coach is a rule, not a rented model. If a phrase is in the track list, it counts. If it is not, it does not. That is the whole method, and it is why the same transcript scores the same way on Tuesday and on Friday.
      </p>
    </div>
  );
}
