import type { Metadata } from "next";
import Link from "next/link";
import { register } from "@/server/auth-actions";
import { Flash } from "@/components/ui";
import { first } from "@/lib/query";

export const metadata: Metadata = { title: "Register" };

export default async function RegisterPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  return (
    <div className="wrap narrow section">
      <p className="kicker">Register</p>
      <h1>Start as a rep.</h1>
      <p className="lede">New accounts are reps. A manager or administrator can change a role later. Passwords need a letter and a number.</p>
      <Flash notice={first(query.notice)} error={first(query.error)} />
      <form action={register} className="form-grid card">
        <label className="field">Name<input className="input" name="name" required minLength={2} /></label>
        <label className="field">Email<input className="input" name="email" type="email" required /></label>
        <label className="field">Password<input className="input" name="password" type="password" required minLength={8} autoComplete="new-password" /></label>
        <label className="field">Confirm password<input className="input" name="confirm" type="password" required autoComplete="new-password" /></label>
        <button className="btn btn-primary" type="submit">Create account</button>
      </form>
      <p>Already on the desk? <Link href="/login">Log in</Link>.</p>
    </div>
  );
}
