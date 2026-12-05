import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { hasPerm } from "@/lib/access";
import { requireUser } from "@/lib/session";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { Flash, PageIntro } from "@/components/ui";
import { first } from "@/lib/query";
import { formatWhen } from "@/lib/format";
import { createNotification, deleteNotification } from "@/server/system-actions";

export const metadata: Metadata = { title: "Notifications" };

export default async function AdminNotificationsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requireUser();
  const query = await searchParams;
  const [rows, users] = await Promise.all([
    prisma.notification.findMany({ include: { user: true }, orderBy: { createdAt: "desc" }, take: 80 }),
    prisma.user.findMany({ orderBy: { name: "asc" } }),
  ]);
  const canWrite = hasPerm(actor, "notifications.write");
  return (
    <>
      <PageIntro kicker="Admin" title="Notifications" lede="In-app notes only. This build does not send email." />
      <Flash notice={first(query.notice)} error={first(query.error)} />
      {canWrite ? (
        <form action={createNotification} className="form-grid card" style={{ marginBottom: "1rem" }}>
          <label className="field">
            Person
            <select className="select" name="userId" required>
              {users.map((user) => <option key={user.id} value={user.id}>{user.name}</option>)}
            </select>
          </label>
          <label className="field">Title<input className="input" name="title" required /></label>
          <label className="field">Message<textarea className="textarea" name="body" required /></label>
          <label className="field">Link<input className="input" name="href" placeholder="/calls" /></label>
          <button className="btn btn-primary" type="submit">Send</button>
        </form>
      ) : null}
      <ul className="hit-list">
        {rows.map((row) => (
          <li key={row.id} className="card">
            <strong>{row.title}</strong>
            <p className="muted">{row.user.name} · {formatWhen(row.createdAt)} · {row.read ? "Read" : "Unread"}</p>
            <p>{row.body}</p>
            {canWrite ? (
              <form action={deleteNotification}>
                <input type="hidden" name="id" value={row.id} />
                <ConfirmSubmit label="Delete" message="Delete this notification?" />
              </form>
            ) : null}
          </li>
        ))}
      </ul>
    </>
  );
}
