import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { hasPerm } from "@/lib/access";
import { requireUser } from "@/lib/session";
import { Flash, PageIntro } from "@/components/ui";
import { first } from "@/lib/query";
import { updateUser } from "@/server/people-actions";

export const metadata: Metadata = { title: "Edit user" };

export default async function EditUserPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requireUser();
  const { id } = await params;
  const query = await searchParams;
  const [user, roles] = await Promise.all([
    prisma.user.findUnique({ where: { id }, include: { role: true } }),
    prisma.role.findMany({ orderBy: { name: "asc" } }),
  ]);
  if (!user) notFound();
  const canAssign = hasPerm(actor, "users.roles");
  return (
    <>
      <PageIntro kicker="Admin" title={user.name} lede={user.email} />
      <Flash notice={first(query.notice)} error={first(query.error)} />
      <form action={updateUser} className="form-grid card">
        <input type="hidden" name="id" value={user.id} />
        <label className="field">Name<input className="input" name="name" defaultValue={user.name} required /></label>
        <label className="field">Email<input className="input" name="email" type="email" defaultValue={user.email} required /></label>
        <label className="field">Title<input className="input" name="title" defaultValue={user.title} /></label>
        <label className="field">New password<input className="input" name="password" type="password" placeholder="Leave blank to keep the current password" /></label>
        {canAssign ? (
          <label className="field">
            Role
            <select className="select" name="roleId" defaultValue={user.roleId}>
              {roles.map((role) => <option key={role.id} value={role.id}>{role.name}</option>)}
            </select>
          </label>
        ) : <p className="muted">Role: {user.role.name}. Only an administrator can change it.</p>}
        <button className="btn btn-primary" type="submit">Save user</button>
      </form>
    </>
  );
}
