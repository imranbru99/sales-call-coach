import type { Metadata } from "next";
import { sendContact } from "@/server/contact-actions";
import { Flash } from "@/components/ui";
import { first } from "@/lib/query";
import { CONTACT_TOPICS } from "@/lib/constants";

export const metadata: Metadata = { title: "Contact" };

export default async function ContactPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  return (
    <div className="wrap narrow section">
      <p className="kicker">Contact</p>
      <h1>Write the desk.</h1>
      <p className="lede">Product questions, pilot requests, and security reviews land in the admin console. There is no outbound mail robot on this build.</p>
      <Flash notice={first(query.notice)} error={first(query.error)} />
      <form action={sendContact} className="form-grid card">
        <label className="hp" aria-hidden="true">Website<input className="input" name="website" tabIndex={-1} autoComplete="off" /></label>
        <label className="field">Name<input className="input" name="name" required /></label>
        <label className="field">Email<input className="input" name="email" type="email" required /></label>
        <label className="field">Company<input className="input" name="company" /></label>
        <label className="field">
          Topic
          <select className="select" name="topic" defaultValue="product">
            {CONTACT_TOPICS.map((topic) => <option key={topic} value={topic}>{topic}</option>)}
          </select>
        </label>
        <label className="field">Message<textarea className="textarea" name="message" required minLength={10} /></label>
        <button className="btn btn-primary" type="submit">Send message</button>
      </form>
    </div>
  );
}
