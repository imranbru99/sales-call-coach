import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { callScope, hasPerm } from "@/lib/access";
import { requireUser } from "@/lib/session";
import { Flash, PageIntro, ScorePill } from "@/components/ui";
import { first } from "@/lib/query";
import { formatWhen } from "@/lib/format";
import { isCoachEnabled } from "@/lib/settings";

export const metadata: Metadata = { title: "Dashboard" };

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const query = await searchParams;
  const scope = callScope(user);
  const [calls, totals, openActions, coachOn] = await Promise.all([
    prisma.call.findMany({
      where: scope,
      orderBy: { happenedAt: "desc" },
      take: 6,
      include: { createdBy: true },
    }),
    prisma.call.aggregate({ where: scope, _avg: { score: true }, _count: true }),
    prisma.actionItem.count({ where: { status: "open", call: scope } }),
    isCoachEnabled(),
  ]);
  const average = Math.round(totals._avg.score || 0);
  return (
    <>
      <PageIntro kicker="Desk" title={`Hello, ${user.name.split(" ")[0]}`} lede="Recent calls, the average score on this list, and the open follow-ups still sitting with someone.">
        <Link className="btn btn-primary" href="/calls/new">Log a call</Link>
      </PageIntro>
      <Flash notice={first(query.notice)} error={first(query.error)} />
      <div className="grid-3" style={{ marginBottom: "1rem" }}>
        <div className="card stat"><span className="muted">Calls you can see</span><b>{totals._count}</b></div>
        <div className="card stat"><span className="muted">Average score</span><b>{average}</b></div>
        <div className="card stat"><span className="muted">Open actions</span><b>{openActions}</b></div>
      </div>
      <p className="muted">{coachOn ? "The coach is on. Saving a transcript scores it immediately." : "The coach is off. Transcripts still save, and scores wait."}</p>
      {calls.length === 0 ? <p className="card">No calls yet. Paste a transcript to get the first score.</p> : null}
      <ul className="hit-list">
        {calls.map((call) => (
          <li key={call.id} className="card cluster" style={{ justifyContent: "space-between" }}>
            <div>
              <Link href={`/calls/${call.id}`}><strong>{call.account}</strong> · {call.title}</Link>
              <div className="muted">{formatWhen(call.happenedAt)} · {call.createdBy.name}</div>
            </div>
            <ScorePill score={call.score} />
          </li>
        ))}
      </ul>
      {hasPerm(user, "admin.access") ? <p><Link href="/admin">Open the console</Link></p> : null}
    </>
  );
}
