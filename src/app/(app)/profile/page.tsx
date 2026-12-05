import type { Metadata } from "next";
import { requireUser } from "@/lib/session";
import { Flash, PageIntro } from "@/components/ui";
import { first } from "@/lib/query";
import { THEMES, TIMEZONES } from "@/lib/constants";
import { updateProfile } from "@/server/profile-actions";

export const metadata: Metadata = { title: "Profile" };

export default async function ProfilePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const query = await searchParams;
  return (
    <>
      <PageIntro kicker="Desk" title="Profile" lede={`${user.email} · ${user.role.name}. Theme here is saved on your account and applied on the next visit.`} />
      <Flash notice={first(query.notice)} error={first(query.error)} />
      <form action={updateProfile} className="form-grid card">
        <label className="field">Name<input className="input" name="name" defaultValue={user.name} required /></label>
        <label className="field">Title<input className="input" name="title" defaultValue={user.title} /></label>
        <label className="field">
          Timezone
          <select className="select" name="timezone" defaultValue={user.timezone}>
            {TIMEZONES.map((zone) => <option key={zone} value={zone}>{zone}</option>)}
          </select>
        </label>
        <label className="field">
          Theme
          <select className="select" name="theme" defaultValue={user.theme}>
            {THEMES.map((theme) => <option key={theme} value={theme}>{theme}</option>)}
          </select>
        </label>
        <h2>Change password</h2>
        <label className="field">Current password<input className="input" name="current" type="password" autoComplete="current-password" /></label>
        <label className="field">New password<input className="input" name="password" type="password" autoComplete="new-password" /></label>
        <label className="field">Confirm new password<input className="input" name="confirm" type="password" autoComplete="new-password" /></label>
        <button className="btn btn-primary" type="submit">Save profile</button>
      </form>
    </>
  );
}
