import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { hasPerm } from "@/lib/access";
import { requireUser } from "@/lib/session";
import { CallsTable } from "@/components/calls-table";
import { Empty, Flash, PageIntro } from "@/components/ui";
import { first } from "@/lib/query";

export const metadata: Metadata = { title: "All calls" };

export default async function AdminCallsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const query = await searchParams;
  const q = (first(query.q) || "").trim();
  const calls = await prisma.call.findMany({
    where: q ? { OR: [{ account: { contains: q } }, { title: { contains: q } }] } : {},
    orderBy: { happenedAt: "desc" },
    include: { createdBy: true },
  });
  return (
    <>
      <PageIntro kicker="Admin" title="Calls" lede="Every transcript on the floor.">
        {hasPerm(user, "calls.write") ? <Link className="btn btn-primary" href="/admin/calls/new">Log a call</Link> : null}
        {hasPerm(user, "export.calls") ? <a className="btn btn-secondary" href="/api/calls/export">Export CSV</a> : null}
      </PageIntro>
      <Flash notice={first(query.notice)} error={first(query.error)} />
      <form className="cluster" style={{ marginBottom: "1rem" }}>
        <label className="field" style={{ minWidth: "16rem" }}>
          Search
          <input className="input" name="q" defaultValue={q} />
        </label>
        <button className="btn btn-secondary" type="submit">Search</button>
      </form>
      {calls.length === 0 ? <Empty>No calls match.</Empty> : <CallsTable calls={calls} hrefBase="/admin/calls" />}
    </>
  );
}
