import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { hasPerm } from "@/lib/access";
import { requireUser } from "@/lib/session";
import { Empty, Flash, PageIntro, StatusBadge } from "@/components/ui";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { first } from "@/lib/query";
import { formatDue, isOverdue } from "@/lib/format";
import { deleteAction, updateAction } from "@/server/call-actions";

export const metadata: Metadata = { title: "All actions" };

export default async function AdminActionsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireUser();
  const user = await requireUser();
  const query = await searchParams;
  const items = await prisma.actionItem.findMany({
    include: { call: true, owner: true },
    orderBy: { createdAt: "desc" },
  });
  return (
    <>
      <PageIntro kicker="Admin" title="Action items" lede="Every follow-up saved against a call.">
        {hasPerm(user, "export.actions") ? <a className="btn btn-secondary" href="/api/actions/export">Export CSV</a> : null}
      </PageIntro>
      <Flash notice={first(query.notice)} error={first(query.error)} />
      {items.length === 0 ? <Empty>No action items yet.</Empty> : (
        <div className="table-wrap card">
          <table className="data">
            <thead>
              <tr><th>Action</th><th>Account</th><th>Owner</th><th>Due</th><th>Status</th><th></th></tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td>{item.title}</td>
                  <td><Link href={`/admin/calls/${item.callId}`}>{item.call.account}</Link></td>
                  <td>{item.owner?.name || "Unassigned"}</td>
                  <td>
                    {formatDue(item.dueOn)}
                    {isOverdue(item.dueOn, item.status) ? <span className="badge badge-bad">Overdue</span> : null}
                  </td>
                  <td>
                    {hasPerm(user, "actions.write") ? (
                      <form action={updateAction} className="cluster">
                        <input type="hidden" name="id" value={item.id} />
                        <input type="hidden" name="title" value={item.title} />
                        <input type="hidden" name="dueOn" value={item.dueOn ? item.dueOn.toISOString().slice(0, 10) : ""} />
                        <input type="hidden" name="returnTo" value="admin-actions" />
                        <select className="select" name="status" defaultValue={item.status}>
                          <option value="open">Open</option>
                          <option value="done">Done</option>
                          <option value="blocked">Blocked</option>
                        </select>
                        <button className="btn btn-secondary btn-small" type="submit">Update</button>
                      </form>
                    ) : <StatusBadge status={item.status} />}
                  </td>
                  <td>
                    {hasPerm(user, "actions.delete") ? (
                      <form action={deleteAction}>
                        <input type="hidden" name="id" value={item.id} />
                        <input type="hidden" name="returnTo" value="admin-actions" />
                        <ConfirmSubmit label="Delete" message="Delete this action item?" />
                      </form>
                    ) : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}
