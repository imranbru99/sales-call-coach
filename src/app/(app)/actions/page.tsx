import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { callScope, hasPerm } from "@/lib/access";
import { requireUser } from "@/lib/session";
import { Empty, Flash, PageIntro, StatusBadge } from "@/components/ui";
import { first } from "@/lib/query";
import { formatDue, isOverdue } from "@/lib/format";
import { updateAction } from "@/server/call-actions";

export const metadata: Metadata = { title: "Actions" };

export default async function ActionsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const query = await searchParams;
  const status = first(query.status) || "";
  const items = await prisma.actionItem.findMany({
    where: {
      call: callScope(user),
      ...(status ? { status } : {}),
    },
    include: { call: true, owner: true },
    orderBy: [{ status: "asc" }, { dueOn: "asc" }],
  });
  return (
    <>
      <PageIntro kicker="Desk" title="Action items" lede="Follow-ups saved on the calls you can see.">
        {hasPerm(user, "export.actions") ? <a className="btn btn-secondary" href="/api/actions/export">Export CSV</a> : null}
      </PageIntro>
      <Flash notice={first(query.notice)} error={first(query.error)} />
      <form className="cluster" style={{ marginBottom: "1rem" }}>
        <label className="field">
          Status
          <select className="select" name="status" defaultValue={status}>
            <option value="">All</option>
            <option value="open">Open</option>
            <option value="done">Done</option>
            <option value="blocked">Blocked</option>
          </select>
        </label>
        <button className="btn btn-secondary" type="submit">Filter</button>
      </form>
      {items.length === 0 ? <Empty>No action items in this filter.</Empty> : (
        <div className="table-wrap card">
          <table className="data">
            <thead>
              <tr><th>Action</th><th>Call</th><th>Owner</th><th>Due</th><th>Status</th></tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td>{item.title}</td>
                  <td><Link href={`/calls/${item.callId}`}>{item.call.account}</Link></td>
                  <td>{item.owner?.name || "Unassigned"}</td>
                  <td>
                    {formatDue(item.dueOn)}
                    {isOverdue(item.dueOn, item.status) ? <span className="badge badge-bad">Overdue</span> : null}
                  </td>
                  <td>
                    <form action={updateAction} className="cluster">
                      <input type="hidden" name="id" value={item.id} />
                      <input type="hidden" name="title" value={item.title} />
                      <input type="hidden" name="dueOn" value={item.dueOn ? item.dueOn.toISOString().slice(0, 10) : ""} />
                      <input type="hidden" name="returnTo" value="desk-actions" />
                      <select className="select" name="status" defaultValue={item.status}>
                        <option value="open">Open</option>
                        <option value="done">Done</option>
                        <option value="blocked">Blocked</option>
                      </select>
                      <button className="btn btn-secondary btn-small" type="submit">Update</button>
                      <StatusBadge status={item.status} />
                    </form>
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
