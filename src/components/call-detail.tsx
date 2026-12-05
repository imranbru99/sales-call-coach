import Link from "next/link";
import type { Prisma } from "@prisma/client";
import { ConfirmSubmit } from "./confirm-submit";
import { StatusBadge } from "./ui";
import { formatDue, formatWhen, isOverdue, scoreTone, toDateInput } from "@/lib/format";
import { createAction, deleteAction, deleteCall, enqueueCoach, scoreCallNow, updateAction } from "@/server/call-actions";

export const callDetailInclude = {
  createdBy: true,
  hits: { include: { track: true } },
  actions: { include: { owner: true } },
} satisfies Prisma.CallInclude;

export type CallDetailRecord = Prisma.CallGetPayload<{ include: typeof callDetailInclude }>;

export function CallDetail({
  call,
  coachOn,
  canEdit,
  canDelete,
  canQueue,
  returnTo,
  owners,
}: {
  call: CallDetailRecord;
  coachOn: boolean;
  canEdit: boolean;
  canDelete: boolean;
  canQueue: boolean;
  returnTo: "admin" | "desk";
  owners: { id: string; name: string }[];
}) {
  const hits = [...call.hits].sort((a, b) => a.track.sortOrder - b.track.sortOrder || a.track.label.localeCompare(b.track.label));
  const presentLines = new Set(hits.filter((hit) => hit.present).map((hit) => hit.excerpt));
  const actions = [...call.actions].sort((a, b) => (a.dueOn?.getTime() || 0) - (b.dueOn?.getTime() || 0));

  return (
    <div className="grid-2">
      <section className="card">
        <p className="kicker">{call.account}</p>
        <p className="score-figure" data-tone={scoreTone(call.score)}>
          <b>{call.score}</b>
          <span>out of 100</span>
        </p>
        <p className="muted">{formatWhen(call.happenedAt)} · {call.createdBy.name}</p>
        <h2>Summary</h2>
        <p className="summary">{call.summary || "This call has not been scored yet."}</p>
        <div className="cluster" style={{ marginTop: "1rem" }}>
          {canEdit ? <Link className="btn btn-secondary btn-small" href={returnTo === "admin" ? `/calls/${call.id}/edit?from=admin` : `/calls/${call.id}/edit`}>Edit transcript</Link> : null}
          {canEdit ? (
            <form action={scoreCallNow}>
              <input type="hidden" name="id" value={call.id} />
              <input type="hidden" name="returnTo" value={returnTo} />
              <button className="btn btn-primary btn-small" type="submit" disabled={!coachOn}>Score now</button>
            </form>
          ) : null}
          {canQueue ? (
            <form action={enqueueCoach}>
              <input type="hidden" name="id" value={call.id} />
              <input type="hidden" name="returnTo" value={returnTo} />
              <button className="btn btn-secondary btn-small" type="submit">Queue CALL_COACH</button>
            </form>
          ) : null}
          {canDelete ? (
            <form action={deleteCall}>
              <input type="hidden" name="id" value={call.id} />
              <input type="hidden" name="returnTo" value={returnTo} />
              <ConfirmSubmit label="Delete call" message="Delete this call, its hits, and its action items?" />
            </form>
          ) : null}
        </div>
        {!coachOn ? <p className="muted">coachEnabled is off. Scoring waits until a manager turns it back on.</p> : null}
      </section>

      <section className="card">
        <h2 style={{ marginTop: 0 }}>Talk tracks</h2>
        <ul className="hit-list">
          {hits.length === 0 ? <li className="muted">No hits yet. Score the call to mark each track present or missing.</li> : null}
          {hits.map((hit) => (
            <li key={hit.id}>
              <div className="cluster">
                <strong>{hit.track.label}</strong>
                <span className={hit.present ? "badge badge-present" : "badge badge-missing"}>{hit.present ? "Present" : "Missing"}</span>
              </div>
              {hit.excerpt ? <p className="muted" style={{ margin: "0.25rem 0 0" }}>{hit.excerpt}</p> : null}
            </li>
          ))}
        </ul>
      </section>

      <section className="card" style={{ gridColumn: "1 / -1" }}>
        <h2 style={{ marginTop: 0 }}>Transcript</h2>
        <div className="transcript">
          {call.transcript.split("\n").map((line, index) => (
            <div key={`${index}-${line}`} className={presentLines.has(line.trim()) ? "line-hit" : undefined}>{line || " "}</div>
          ))}
        </div>
      </section>

      <section className="card" style={{ gridColumn: "1 / -1" }}>
        <h2 style={{ marginTop: 0 }}>Action items</h2>
        {actions.length === 0 ? <p className="muted">No follow-ups saved on this call yet.</p> : null}
        <div className="table-wrap">
          <table className="data">
            <thead>
              <tr><th>Action</th><th>Owner</th><th>Due</th><th>Status</th><th></th></tr>
            </thead>
            <tbody>
              {actions.map((item) => (
                <tr key={item.id}>
                  <td>
                    <form action={updateAction} className="form-grid">
                      <input type="hidden" name="id" value={item.id} />
                      <input type="hidden" name="returnTo" value={returnTo} />
                      <input className="input" name="title" defaultValue={item.title} />
                      <label className="field">
                        Due
                        <input className="input" type="date" name="dueOn" defaultValue={toDateInput(item.dueOn)} />
                      </label>
                      <label className="field">
                        Owner
                        <select className="select" name="ownerId" defaultValue={item.ownerId || ""}>
                          <option value="">Unassigned</option>
                          {owners.map((owner) => (
                            <option key={owner.id} value={owner.id}>{owner.name}</option>
                          ))}
                        </select>
                      </label>
                      <label className="field">
                        Status
                        <select className="select" name="status" defaultValue={item.status}>
                          <option value="open">Open</option>
                          <option value="done">Done</option>
                          <option value="blocked">Blocked</option>
                        </select>
                      </label>
                      {isOverdue(item.dueOn, item.status) ? <span className="badge badge-bad">Overdue</span> : <StatusBadge status={item.status} />}
                      <button className="btn btn-secondary btn-small" type="submit">Save</button>
                    </form>
                  </td>
                  <td>{item.owner?.name || "Unassigned"}</td>
                  <td>{formatDue(item.dueOn)}</td>
                  <td><StatusBadge status={item.status} /></td>
                  <td>
                    <form action={deleteAction}>
                      <input type="hidden" name="id" value={item.id} />
                      <input type="hidden" name="returnTo" value={returnTo} />
                      <ConfirmSubmit label="Delete" message="Delete this action item?" />
                    </form>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {canEdit ? (
          <form action={createAction} className="form-grid" style={{ marginTop: "1rem" }}>
            <input type="hidden" name="callId" value={call.id} />
            <input type="hidden" name="returnTo" value={returnTo} />
            <label className="field">
              New action
              <input className="input" name="title" required minLength={2} maxLength={180} placeholder="Send the proposal" />
            </label>
            <div className="grid-2">
              <label className="field">
                Due
                <input className="input" type="date" name="dueOn" />
              </label>
              <label className="field">
                Status
                <select className="select" name="status" defaultValue="open">
                  <option value="open">Open</option>
                  <option value="done">Done</option>
                  <option value="blocked">Blocked</option>
                </select>
              </label>
            </div>
            <label className="field">
              Owner
              <select className="select" name="ownerId" defaultValue={call.createdById}>
                {owners.map((owner) => (
                  <option key={owner.id} value={owner.id}>{owner.name}</option>
                ))}
              </select>
            </label>
            <button className="btn btn-primary" type="submit">Save action item</button>
          </form>
        ) : null}
      </section>
    </div>
  );
}
