import { toDatetimeLocal } from "@/lib/format";

export function CallForm({
  action,
  submitLabel,
  returnTo,
  call,
  owners,
}: {
  action: (formData: FormData) => Promise<void>;
  submitLabel: string;
  returnTo: "admin" | "desk";
  call?: { id: string; account: string; title: string; transcript: string; happenedAt: Date; createdById: string };
  owners?: { id: string; name: string }[];
}) {
  return (
    <form action={action} className="form-grid card">
      {call ? <input type="hidden" name="id" value={call.id} /> : null}
      <input type="hidden" name="returnTo" value={returnTo} />
      <label className="field">
        Account
        <input className="input" name="account" required minLength={2} maxLength={120} defaultValue={call?.account || ""} />
      </label>
      <label className="field">
        Title
        <input className="input" name="title" required minLength={2} maxLength={140} defaultValue={call?.title || ""} />
      </label>
      <label className="field">
        When it happened
        <input className="input" type="datetime-local" name="happenedAt" required defaultValue={call ? toDatetimeLocal(call.happenedAt) : ""} />
      </label>
      {owners && owners.length > 0 ? (
        <label className="field">
          Owner
          <select className="select" name="createdById" defaultValue={call?.createdById || owners[0]?.id}>
            {owners.map((owner) => (
              <option key={owner.id} value={owner.id}>{owner.name}</option>
            ))}
          </select>
        </label>
      ) : null}
      <label className="field">
        Transcript
        <textarea className="textarea" name="transcript" required minLength={12} maxLength={20000} defaultValue={call?.transcript || ""} style={{ minHeight: "16rem" }} />
      </label>
      <button className="btn btn-primary" type="submit">{submitLabel}</button>
    </form>
  );
}
