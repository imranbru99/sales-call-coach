import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { hasPerm } from "@/lib/access";
import { requireUser } from "@/lib/session";
import { Flash, PageIntro, StatusBadge } from "@/components/ui";
import { first } from "@/lib/query";
import { formatWhen } from "@/lib/format";
import { enqueueCoach } from "@/server/call-actions";
import { retryJob, runPendingJobs } from "@/server/system-actions";

export const metadata: Metadata = { title: "Jobs" };

export default async function JobsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const query = await searchParams;
  const [jobs, calls] = await Promise.all([
    prisma.job.findMany({ orderBy: { createdAt: "desc" }, take: 40 }),
    prisma.call.findMany({ orderBy: { happenedAt: "desc" }, select: { id: true, account: true, title: true } }),
  ]);
  const canRun = hasPerm(user, "jobs.manage");
  return (
    <>
      <PageIntro kicker="Admin" title="Jobs" lede="CALL_COACH scores one call. npm run jobs and the button below run the same worker. If coachEnabled is off, the job completes as skipped." />
      <Flash notice={first(query.notice)} error={first(query.error)} />
      {canRun ? (
        <div className="cluster" style={{ marginBottom: "1rem" }}>
          <form action={runPendingJobs}>
            <button className="btn btn-primary" type="submit">Run pending jobs</button>
          </form>
          <form action={enqueueCoach} className="cluster">
            <input type="hidden" name="returnTo" value="jobs" />
            <select className="select" name="callId" required>
              {calls.map((call) => <option key={call.id} value={call.id}>{call.account} — {call.title}</option>)}
            </select>
            <button className="btn btn-secondary" type="submit">Queue CALL_COACH</button>
          </form>
        </div>
      ) : <p className="muted">You can read the queue. Running it requires jobs.manage.</p>}
      <div className="table-wrap card">
        <table className="data">
          <thead>
            <tr><th>When</th><th>Type</th><th>Status</th><th>Attempts</th><th>Result</th><th></th></tr>
          </thead>
          <tbody>
            {jobs.map((job) => (
              <tr key={job.id}>
                <td>{formatWhen(job.createdAt)}</td>
                <td>{job.type}</td>
                <td><StatusBadge status={job.status} /></td>
                <td>{job.attempts}/{job.maxAttempts}</td>
                <td>{job.lastError || job.result}</td>
                <td>
                  {canRun && job.status !== "pending" ? (
                    <form action={retryJob}>
                      <input type="hidden" name="id" value={job.id} />
                      <button className="btn btn-secondary btn-small" type="submit">Retry</button>
                    </form>
                  ) : null}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
