import Link from "next/link";
import { ThemeToggle } from "./theme-toggle";
import { Wordmark } from "./wordmark";
import { logout } from "@/server/auth-actions";
import type { SessionUser } from "@/lib/access";
import { hasPerm } from "@/lib/access";

const links = [
  ["Features", "/features"],
  ["Pricing", "/pricing"],
  ["Journal", "/blog"],
  ["About", "/about"],
  ["Contact", "/contact"],
];

export function MarketingHeader({ user }: { user: SessionUser | null }) {
  return (
    <header className="wrap site-header">
      <Wordmark />
      <nav className="desktop-nav nav-links" aria-label="Primary">
        {links.map(([label, href]) => (
          <Link key={href} href={href} className="nav-link">{label}</Link>
        ))}
        <ThemeToggle />
        {user ? (
          <Link className="btn btn-primary btn-small" href="/dashboard">Open desk</Link>
        ) : (
          <>
            <Link className="nav-link" href="/login">Log in</Link>
            <Link className="btn btn-primary btn-small" href="/register">Start a desk</Link>
          </>
        )}
      </nav>
      <details className="menu">
        <summary>Menu</summary>
        <nav aria-label="Mobile">
          {links.map(([label, href]) => (
            <Link key={href} href={href} className="nav-link">{label}</Link>
          ))}
          <ThemeToggle />
          {user ? <Link href="/dashboard">Open desk</Link> : <Link href="/login">Log in</Link>}
        </nav>
      </details>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="wrap footer-grid">
        <div>
          <Wordmark />
          <p>Callstead scores a pasted transcript against the talk tracks your team expects, then writes a short summary from the opening, the close, and the hits.</p>
        </div>
        <div>
          <strong>Product</strong>
          <div className="cluster" style={{ display: "grid", gap: "0.35rem", marginTop: "0.4rem" }}>
            <Link href="/features">Talk tracks</Link>
            <Link href="/pricing">Pricing</Link>
            <Link href="/blog">Journal</Link>
            <Link href="/contact">Contact</Link>
          </div>
        </div>
        <div>
          <strong>Legal</strong>
          <div className="cluster" style={{ display: "grid", gap: "0.35rem", marginTop: "0.4rem" }}>
            <Link href="/privacy">Privacy</Link>
            <Link href="/terms">Terms</Link>
            <Link href="/about">About</Link>
            <Link href="/server-error">Server error</Link>
          </div>
        </div>
      </div>
    </footer>
  );
}

export function AppFrame({
  user,
  path,
  unread,
  children,
}: {
  user: SessionUser;
  path: string;
  unread: number;
  children: React.ReactNode;
}) {
  const items = [
    ["/dashboard", "Dashboard"],
    ["/calls", "Calls"],
    ["/actions", "Actions"],
    ["/notifications", unread ? `Inbox (${unread})` : "Inbox"],
    ["/profile", "Profile"],
  ];
  if (hasPerm(user, "admin.access")) items.push(["/admin", "Admin"]);
  return (
    <div className="wrap" style={{ paddingBottom: "3rem" }}>
      <header className="app-header">
        <Wordmark />
        <div className="cluster">
          <span className="muted">{user.name} · {user.role.name}</span>
          <ThemeToggle />
          <form action={logout}><button className="btn btn-secondary btn-small">Log out</button></form>
        </div>
      </header>
      <div className="app-shell">
        <nav className="side-nav" aria-label="Desk">
          {items.map(([href, label]) => (
            <Link key={href} href={href} className="nav-link" data-active={path === href || (href !== "/dashboard" && path.startsWith(href))}>
              {label}
            </Link>
          ))}
        </nav>
        <div>{children}</div>
      </div>
    </div>
  );
}

export function AdminFrame({
  user,
  path,
  children,
}: {
  user: SessionUser;
  path: string;
  children: React.ReactNode;
}) {
  const items = [
    ["/admin", "Overview"],
    ["/admin/calls", "Calls"],
    ["/admin/actions", "Actions"],
    ["/admin/tracks", "Talk tracks"],
    ["/admin/users", "Users"],
    ["/admin/roles", "Roles"],
    ["/admin/permissions", "Permissions"],
    ["/admin/notifications", "Notifications"],
    ["/admin/audit", "Audit"],
    ["/admin/jobs", "Jobs"],
    ["/admin/settings", "Settings"],
    ["/admin/blog", "Journal"],
    ["/admin/contacts", "Contacts"],
    ["/admin/testimonials", "Testimonials"],
    ["/admin/pricing", "Pricing"],
    ["/admin/media", "Media"],
  ];
  return (
    <div className="wrap" style={{ paddingBottom: "3rem" }}>
      <header className="app-header">
        <Wordmark />
        <div className="cluster">
          <Link className="nav-link" href="/dashboard">Desk</Link>
          <span className="muted">{user.role.name}</span>
          <ThemeToggle />
          <form action={logout}><button className="btn btn-secondary btn-small">Log out</button></form>
        </div>
      </header>
      <div className="app-shell">
        <nav className="side-nav" aria-label="Admin">
          {items.map(([href, label]) => {
            const active = href === "/admin" ? path === "/admin" : path.startsWith(href);
            return (
              <Link key={href} href={href} className="nav-link" data-active={active}>{label}</Link>
            );
          })}
        </nav>
        <div>{children}</div>
      </div>
    </div>
  );
}
