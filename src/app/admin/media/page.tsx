import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { hasPerm } from "@/lib/access";
import { requireUser } from "@/lib/session";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { Flash, PageIntro } from "@/components/ui";
import { first } from "@/lib/query";
import { deleteMedia, updateMediaAlt, uploadMedia } from "@/server/content-actions";

export const metadata: Metadata = { title: "Media" };

export default async function MediaPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const query = await searchParams;
  const assets = await prisma.mediaAsset.findMany({ orderBy: { createdAt: "desc" }, include: { uploadedBy: true } });
  const canWrite = hasPerm(user, "media.write");
  return (
    <>
      <PageIntro kicker="Admin" title="Media" lede="PNG, JPEG, WebP, or GIF up to 2 MB. Files are stored on this server under public/uploads." />
      <Flash notice={first(query.notice)} error={first(query.error)} />
      {canWrite ? (
        <form action={uploadMedia} className="form-grid card" style={{ marginBottom: "1rem" }}>
          <label className="field">Image<input className="input" type="file" name="file" accept="image/png,image/jpeg,image/webp,image/gif" required /></label>
          <label className="field">Alt text<input className="input" name="alt" required /></label>
          <button className="btn btn-primary" type="submit">Upload</button>
        </form>
      ) : null}
      <div className="grid-3">
        {assets.map((asset) => (
          <article className="card" key={asset.id}>
            {asset.mimeType.startsWith("image/") ? (
              // Local uploads and the brand mark are served from this app.
              // eslint-disable-next-line @next/next/no-img-element
              <img src={asset.url} alt={asset.alt} style={{ width: "100%", borderRadius: "0.8rem" }} />
            ) : null}
            <p>{asset.alt}</p>
            <p className="muted">{asset.filename} · {asset.sizeBytes} bytes · {asset.uploadedBy?.name || "Seed"}</p>
            {canWrite ? (
              <form action={updateMediaAlt} className="cluster">
                <input type="hidden" name="id" value={asset.id} />
                <input className="input" name="alt" defaultValue={asset.alt} />
                <button className="btn btn-secondary btn-small" type="submit">Save alt</button>
              </form>
            ) : null}
            {canWrite ? (
              <form action={deleteMedia}>
                <input type="hidden" name="id" value={asset.id} />
                <ConfirmSubmit label="Delete file" message="Delete this file from the library?" />
              </form>
            ) : null}
          </article>
        ))}
      </div>
    </>
  );
}
