import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { hasPerm } from "@/lib/access";
import { requireUser } from "@/lib/session";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { Flash, PageIntro } from "@/components/ui";
import { first } from "@/lib/query";
import { deleteTrack, saveTrack } from "@/server/system-actions";

export const metadata: Metadata = { title: "Talk tracks" };

export default async function TracksPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const query = await searchParams;
  const tracks = await prisma.talkTrack.findMany({ orderBy: [{ sortOrder: "asc" }, { label: "asc" }] });
  const canWrite = hasPerm(user, "tracks.write");
  return (
    <>
      <PageIntro kicker="Admin" title="Talk tracks" lede="Keywords are matched as phrases. Short tokens such as q2 only count on a word boundary. Rescore a call after you edit a list." />
      <Flash notice={first(query.notice)} error={first(query.error)} />
      <div className="grid-2">
        {tracks.map((track) => (
          <article className="card" key={track.id}>
            {canWrite ? (
              <form action={saveTrack} className="form-grid">
                <input type="hidden" name="id" value={track.id} />
                <label className="field">Code<input className="input" name="code" defaultValue={track.code} required /></label>
                <label className="field">Label<input className="input" name="label" defaultValue={track.label} required /></label>
                <label className="field">Sort<input className="input" name="sortOrder" type="number" min={0} max={100} defaultValue={track.sortOrder} /></label>
                <label className="field">Keywords, one per line<textarea className="textarea" name="keywords" defaultValue={track.keywords} required /></label>
                <button className="btn btn-primary" type="submit">Save track</button>
              </form>
            ) : (
              <>
                <h2>{track.label}</h2>
                <p className="muted">{track.code}</p>
                <pre className="transcript">{track.keywords}</pre>
              </>
            )}
            {canWrite ? (
              <form action={deleteTrack} style={{ marginTop: "0.6rem" }}>
                <input type="hidden" name="id" value={track.id} />
                <ConfirmSubmit label="Delete track" message="Delete this talk track and its hits?" />
              </form>
            ) : null}
          </article>
        ))}
      </div>
      {canWrite ? (
        <form action={saveTrack} className="form-grid card" style={{ marginTop: "1rem" }}>
          <h2>New track</h2>
          <label className="field">Code<input className="input" name="code" required placeholder="champion" /></label>
          <label className="field">Label<input className="input" name="label" required /></label>
          <label className="field">Sort<input className="input" name="sortOrder" type="number" min={0} max={100} defaultValue={tracks.length + 1} /></label>
          <label className="field">Keywords<textarea className="textarea" name="keywords" required placeholder={"economic buyer\ndecision maker"} /></label>
          <button className="btn btn-secondary" type="submit">Add track</button>
        </form>
      ) : null}
    </>
  );
}
