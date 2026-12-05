"use client";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <html lang="en">
      <body style={{ fontFamily: "Georgia, serif", padding: "3rem", background: "#eef3f6", color: "#102033" }}>
        <p>Callstead</p>
        <h1>The desk hit an unexpected error.</h1>
        <p>{error.message || "Reload the page to try again."}</p>
        <button type="button" onClick={() => reset()}>Try again</button>
      </body>
    </html>
  );
}
