import type { Metadata } from "next";

export const metadata: Metadata = { title: "Privacy" };

export default function PrivacyPage() {
  return (
    <div className="wrap narrow section">
      <p className="kicker">Privacy</p>
      <h1>What stays on this desk.</h1>
      <p>Callstead stores the account name, the call title, the transcript you paste, the score, the summary, the talk-track hits, and the action items you save. It also stores your name, email, password hash, and the audit trail of sign-ins and edits.</p>
      <p>Transcripts are not sent to a paid API. Scoring runs on this server against the keyword lists in the database. There is no audio upload, so there is no recording file to retain.</p>
      <p>Contact messages stay in the console until a manager archives or deletes them. Session tokens sit in an httpOnly cookie named cc_session and expire after seven days. Administrators can set a new password when someone is locked out, because this build does not send mail.</p>
      <p>Uploaded images live on the server disk under public/uploads. Do not upload a file you would not put on an internal share.</p>
    </div>
  );
}
