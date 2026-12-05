import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { Empty, Flash, PageIntro } from "@/components/ui";
import { first } from "@/lib/query";
import { formatWhen } from "@/lib/format";
import { markAllNotificationsRead, markNotificationRead } from "@/server/profile-actions";

export const metadata: Metadata = { title: "Inbox" };

export default async function NotificationsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const query = await searchParams;
  const rows = await prisma.notification.findMany({
    where: { userId: user.id },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  return (
    <>
      <PageIntro kicker="Desk" title="Inbox" lede="Scores and notes sent to you. Nothing leaves the app.">
        <form action={markAllNotificationsRead}><button className="btn btn-secondary" type="submit">Mark all read</button></form>
      </PageIntro>
      <Flash notice={first(query.notice)} error={first(query.error)} />
      {rows.length === 0 ? <Empty>No notifications yet. A scored call will land here.</Empty> : null}
      <ul className="hit-list">
        {rows.map((row) => (
          <li key={row.id} className="card">
            <div className="cluster" style={{ justifyContent: "space-between" }}>
              <strong>{row.title}</strong>
              <span className="muted">{formatWhen(row.createdAt)} · {row.read ? "Read" : "Unread"}</span>
            </div>
            <p>{row.body}</p>
            <div className="cluster">
              {row.href ? <Link href={row.href}>Open</Link> : null}
              {row.read ? null : (
                <form action={markNotificationRead}>
                  <input type="hidden" name="id" value={row.id} />
                  <button className="btn btn-secondary btn-small" type="submit">Mark read</button>
                </form>
              )}
            </div>
          </li>
        ))}
      </ul>
    </>
  );
}
