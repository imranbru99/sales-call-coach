import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { callScope } from "@/lib/access";
import { requireUser } from "@/lib/session";
import { CallsTable } from "@/components/calls-table";
import { Empty, Flash, PageIntro } from "@/components/ui";
import { first } from "@/lib/query";

export const metadata: Metadata = { title: "Calls" };

export default async function CallsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const query = await searchParams;
  const q = (first(query.q) || "").trim();
  const calls = await prisma.call.findMany({
    where: {
      AND: [
        callScope(user),
        q ? { OR: [{ account: { contains: q } }, { title: { contains: q } }] } : {},
      ],
    },
    orderBy: { happenedAt: "desc" },
    include: { createdBy: true },
  });
  return (
    <>
      <PageIntro kicker="Desk" title="Calls" lede="Every transcript you can open, with the latest score beside the account.">
        <Link className="btn btn-primary" href="/calls/new">Log a call</Link>
      </PageIntro>
      <Flash notice={first(query.notice)} error={first(query.error)} />
      <form className="cluster" style={{ marginBottom: "1rem" }}>
        <label className="field" style={{ minWidth: "16rem" }}>
          Search account or title
          <input className="input" name="q" defaultValue={q} />
        </label>
        <button className="btn btn-secondary" type="submit">Search</button>
      </form>
      {calls.length === 0 ? <Empty>No calls match this view.</Empty> : <CallsTable calls={calls} hrefBase="/calls" />}
    </>
  );
}
