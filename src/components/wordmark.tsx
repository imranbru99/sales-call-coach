import Link from "next/link";
import { APP_NAME } from "@/lib/constants";

export function Wordmark() {
  return (
    <Link href="/" className="wordmark">
      <span className="mark" aria-hidden="true">Cs</span>
      <span>
        <strong>{APP_NAME}</strong>
        <small>Call coach</small>
      </span>
    </Link>
  );
}
