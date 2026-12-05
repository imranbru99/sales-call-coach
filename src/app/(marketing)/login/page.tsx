import type { Metadata } from "next";
import Link from "next/link";
import { login } from "@/server/auth-actions";
import { Flash } from "@/components/ui";
import { first } from "@/lib/query";
import { safeNext } from "@/lib/validators";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const query = await searchParams;
  const next = safeNext(first(query.next));
  return (
    <div className="wrap narrow section">
      <p className="kicker">Log in</p>
      <h1>Back to the desk.</h1>
      <Flash notice={first(query.notice)} error={first(query.error)} />
      <form action={login} className="form-grid card">
        <input type="hidden" name="next" value={next} />
        <label className="field">Email<input className="input" name="email" type="email" required autoComplete="username" /></label>
        <label className="field">Password<input className="input" name="password" type="password" required autoComplete="current-password" /></label>
        <button className="btn btn-primary" type="submit">Log in</button>
      </form>
      <p>Need an account? <Link href="/register">Register as a rep</Link>.</p>
    </div>
  );
}
