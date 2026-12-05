import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { hasPerm } from "@/lib/access";
import { requireUser } from "@/lib/session";
import { Flash, PageIntro } from "@/components/ui";
import { first } from "@/lib/query";
import { createUser } from "@/server/people-actions";

export const metadata: Metadata = { title: "New user" };

export default async function NewUserPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requireUser();
  const query = await searchParams;
  const roles = await prisma.role.findMany({ orderBy: { name: "asc" } });
  const rep = roles.find((role) => role.key === "USER");
  const canAssign = hasPerm(actor, "users.roles");
  return (
    <>
      <PageIntro kicker="Admin" title="New user" lede={canAssign ? "Choose the role this person should have." : "Managers can create reps. An administrator assigns any other role."} />
      <Flash notice={first(query.notice)} error={first(query.error)} />
      <form action={createUser} className="form-grid card">
        <label className="field">Name<input className="input" name="name" required /></label>
        <label className="field">Email<input className="input" name="email" type="email" required /></label>
        <label className="field">Title<input className="input" name="title" /></label>
        <label className="field">Password<input className="input" name="password" type="password" required /></label>
        {canAssign ? (
          <label className="field">
            Role
            <select className="select" name="roleId" defaultValue={rep?.id}>
              {roles.map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}
            </select>
          </label>
        ) : <p className="muted">This account will be a rep.</p>}
        <button className="btn btn-primary" type="submit">Create user</button>
      </form>
    </>
  );
}
