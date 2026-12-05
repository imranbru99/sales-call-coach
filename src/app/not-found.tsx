import Link from "next/link";

export default function NotFound() {
  return (
    <main id="main" className="narrow section">
      <p className="kicker">404</p>
      <h1>That page is not on the desk.</h1>
      <p className="lede">The address does not match a public page or a call you can open.</p>
      <Link className="btn btn-primary" href="/">Back home</Link>
    </main>
  );
}
