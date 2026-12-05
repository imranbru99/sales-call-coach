import Link from "next/link";
import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { hasPerm } from "@/lib/access";
import { requireUser } from "@/lib/session";
import { addDays, startOfWeek, weekLabel } from "@/lib/format";
import { isCoachEnabled } from "@/lib/settings";
import { Flash, MeterList, PageIntro } from "@/components/ui";
import { first } from "@/lib/query";
import { setCoach } from "@/server/system-actions";

export const metadata: Metadata = { title: "Admin" };

export default async function AdminHome({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const query = await searchParams;
  const weekStart = startOfWeek(new Date());
  const windowStart = addDays(weekStart, -49);
  const [calls, scores, hits, pendingJobs, openContacts, coachOn] = await Promise.all([
    prisma.call.findMany({ where: { happenedAt: { gte: windowStart } }, select: { happenedAt: true } }),
    prisma.call.findMany({ select: { score: true } }),
    prisma.callHit.findMany({ where: { present: true }, select: { track: { select: { label: true } } } }),
    prisma.job.count({ where: { status: "pending" } }),
    prisma.contactMessage.count({ where: { status: "new" } }),
    isCoachEnabled(),
  ]);
  const bands = [
    { label: "Thin, 0 to 39", value: scores.filter((call) => call.score < 40).length },
    { label: "Partial, 40 to 69", value: scores.filter((call) => call.score >= 40 && call.score < 70).length },
    { label: "Strong, 70 to 100", value: scores.filter((call) => call.score >= 70).length },
  ];
  const weeks = Array.from({ length: 8 }, (_, index) => addDays(weekStart, (index - 7) * 7));
  const weekRows = weeks.map((start) => ({
    label: weekLabel(start),
    value: calls.filter((call) => call.happenedAt >= start && call.happenedAt < addDays(start, 7)).length,
  }));
  const byTrack = new Map<string, number>();
  for (const hit of hits) byTrack.set(hit.track.label, (byTrack.get(hit.track.label) || 0) + 1);
  const trackRows = [...byTrack.entries()].map(([label, value]) => ({ label, value }));

  return (
    <>
      <PageIntro kicker="Admin" title="Floor pulse" lede="Score bands, calls across eight weeks, and how often each talk track shows up.">
        {hasPerm(user, "export.calls") ? <a className="btn btn-secondary" href="/api/calls/export">Export calls CSV</a> : null}
        {hasPerm(user, "export.actions") ? <a className="btn btn-secondary" href="/api/actions/export">Export actions CSV</a> : null}
      </PageIntro>
      <Flash notice={first(query.notice)} error={first(query.error)} />
      <div className="grid-3" style={{ marginBottom: "1rem" }}>
        <div className="card stat"><span className="muted">Pending jobs</span><b>{pendingJobs}</b></div>
        <div className="card stat"><span className="muted">New messages</span><b>{openContacts}</b></div>
        <div className="card stat"><span className="muted">Coach</span><b>{coachOn ? "On" : "Off"}</b></div>
      </div>
      {hasPerm(user, "settings.write") ? (
        <form action={setCoach} style={{ marginBottom: "1rem" }}>
          <input type="hidden" name="value" value={coachOn ? "false" : "true"} />
          <button className="btn btn-secondary" type="submit">{coachOn ? "Turn coach off" : "Turn coach on"}</button>
        </form>
      ) : null}
      <div className="grid-2">
        <MeterList title="Calls by score band" rows={bands} />
        <MeterList title="Calls per week" rows={weekRows} />
      </div>
      <div style={{ marginTop: "1rem" }}>
        <MeterList title="Present talk tracks" rows={trackRows} />
      </div>
      <p><Link href="/admin/jobs">Review the job queue</Link></p>
    </>
  );
}
