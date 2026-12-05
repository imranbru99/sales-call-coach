import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { hasPerm } from "@/lib/access";
import { requireUser } from "@/lib/session";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { Flash, PageIntro } from "@/components/ui";
import { first } from "@/lib/query";
import { deleteSetting, saveSetting } from "@/server/system-actions";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const query = await searchParams;
  const settings = await prisma.setting.findMany({ orderBy: { key: "asc" } });
  const canWrite = hasPerm(user, "settings.write");
  return (
    <>
      <PageIntro kicker="Admin" title="Settings" lede="coachEnabled must be true or false. When it is false, scores stay put and CALL_COACH jobs skip." />
      <Flash notice={first(query.notice)} error={first(query.error)} />
      <div className="grid-2">
        {settings.map((setting) => (
          <article className="card" key={setting.id}>
            {canWrite ? (
              <form action={saveSetting} className="form-grid">
                <input type="hidden" name="key" value={setting.key} />
                <label className="field">
                  {setting.key}
                  <input className="input" name="value" defaultValue={setting.value} />
                </label>
                <button className="btn btn-primary" type="submit">Save</button>
              </form>
            ) : (
              <p><strong>{setting.key}</strong> {setting.value}</p>
            )}
            {canWrite && setting.key !== "coachEnabled" && setting.key !== "orgName" ? (
              <form action={deleteSetting}>
                <input type="hidden" name="key" value={setting.key} />
                <ConfirmSubmit label="Remove" message={`Remove ${setting.key}?`} />
              </form>
            ) : null}
          </article>
        ))}
      </div>
      {canWrite ? (
        <form action={saveSetting} className="form-grid card" style={{ marginTop: "1rem" }}>
          <h2>New setting</h2>
          <label className="field">Key<input className="input" name="key" required /></label>
          <label className="field">Value<input className="input" name="value" required /></label>
          <button className="btn btn-secondary" type="submit">Add setting</button>
        </form>
      ) : null}
    </>
  );
}
