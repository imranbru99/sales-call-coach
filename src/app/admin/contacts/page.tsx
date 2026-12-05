import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { hasPerm } from "@/lib/access";
import { requireUser } from "@/lib/session";
import { CONTACT_STATUSES } from "@/lib/constants";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { Empty, Flash, PageIntro } from "@/components/ui";
import { first } from "@/lib/query";
import { formatWhen } from "@/lib/format";
import { deleteContact, updateContact } from "@/server/content-actions";

export const metadata: Metadata = { title: "Contacts" };

export default async function ContactsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requireUser();
  const query = await searchParams;
  const [messages, users] = await Promise.all([
    prisma.contactMessage.findMany({ include: { assignee: true }, orderBy: { createdAt: "desc" } }),
    prisma.user.findMany({ orderBy: { name: "asc" } }),
  ]);
  const canWrite = hasPerm(actor, "contacts.write");
  return (
    <>
      <PageIntro kicker="Admin" title="Contact messages" lede="Messages from the public form. A filled honeypot is dropped before it is stored." />
      <Flash notice={first(query.notice)} error={first(query.error)} />
      {messages.length === 0 ? <Empty>No messages yet.</Empty> : null}
      <ul className="hit-list">
        {messages.map((message) => (
          <li key={message.id} className="card">
            <strong>{message.name}</strong> · {message.email}
            <p className="muted">{message.company || "No company"} · {message.topic} · {formatWhen(message.createdAt)}</p>
            <p>{message.message}</p>
            {canWrite ? (
              <form action={updateContact} className="cluster">
                <input type="hidden" name="id" value={message.id} />
                <select className="select" name="status" defaultValue={message.status}>
                  {CONTACT_STATUSES.map((status) => <option key={status} value={status}>{status}</option>)}
                </select>
                <select className="select" name="assigneeId" defaultValue={message.assigneeId || ""}>
                  <option value="">Unassigned</option>
                  {users.map((user) => <option key={user.id} value={user.id}>{user.name}</option>)}
                </select>
                <button className="btn btn-secondary btn-small" type="submit">Save</button>
              </form>
            ) : null}
            {canWrite ? (
              <form action={deleteContact}>
                <input type="hidden" name="id" value={message.id} />
                <ConfirmSubmit label="Delete" message="Delete this message?" />
              </form>
            ) : null}
          </li>
        ))}
      </ul>
    </>
  );
}
