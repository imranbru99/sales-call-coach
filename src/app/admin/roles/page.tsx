import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { hasPerm } from "@/lib/access";
import { requireUser } from "@/lib/session";
import { SYSTEM_ROLE_KEYS } from "@/lib/constants";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { Flash, PageIntro } from "@/components/ui";
import { first } from "@/lib/query";
import { createRole, deleteRole, updateRole } from "@/server/people-actions";

export const metadata: Metadata = { title: "Roles" };

export default async function RolesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requireUser();
  const query = await searchParams;
  const [roles, permissions] = await Promise.all([
    prisma.role.findMany({
      include: { permissions: true, _count: { select: { users: true } } },
      orderBy: { name: "asc" },
    }),
    prisma.permission.findMany({ orderBy: { key: "asc" } }),
  ]);
  const canWrite = hasPerm(actor, "roles.write");
  return (
    <>
      <PageIntro
        kicker="Admin"
        title="Roles"
        lede={canWrite ? "Built-in roles stay. The administrator role must keep console access, role edits, and user deletion." : "You can read roles. Only an administrator can change them."}
      />
      <Flash notice={first(query.notice)} error={first(query.error)} />
      <div className="grid-2">
        {roles.map((role) => {
          const selected = new Set(role.permissions.map((row) => row.permissionId));
          return (
            <article className="card" key={role.id}>
              {canWrite ? (
                <form action={updateRole} className="form-grid">
                  <input type="hidden" name="id" value={role.id} />
                  <p className="muted">{role.key} · {role._count.users} people</p>
                  <label className="field">Name<input className="input" name="name" defaultValue={role.name} required /></label>
                  <label className="field">Description<textarea className="textarea" name="description" defaultValue={role.description} required /></label>
                  <div className="check-list">
                    {permissions.map((permission) => (
                      <label key={permission.id}>
                        <input type="checkbox" name="permissionId" value={permission.id} defaultChecked={selected.has(permission.id)} />
                        {permission.key}
                      </label>
                    ))}
                  </div>
                  <button className="btn btn-primary" type="submit">Save role</button>
                </form>
              ) : (
                <>
                  <h2>{role.name}</h2>
                  <p>{role.description}</p>
                  <p className="muted">{role.key} · {role._count.users} people</p>
                  <ul>
                    {permissions.filter((permission) => selected.has(permission.id)).map((permission) => (
                      <li key={permission.id}>{permission.key}</li>
                    ))}
                  </ul>
                </>
              )}
              {canWrite && !SYSTEM_ROLE_KEYS.includes(role.key) ? (
                <form action={deleteRole}>
                  <input type="hidden" name="id" value={role.id} />
                  <ConfirmSubmit label="Delete role" message="Delete this role?" />
                </form>
              ) : null}
            </article>
          );
        })}
      </div>
      {canWrite ? (
        <form action={createRole} className="form-grid card" style={{ marginTop: "1rem" }}>
          <h2>New role</h2>
          <label className="field">Key<input className="input" name="key" required placeholder="COACH" /></label>
          <label className="field">Name<input className="input" name="name" required /></label>
          <label className="field">Description<textarea className="textarea" name="description" required /></label>
          <button className="btn btn-secondary" type="submit">Create role</button>
        </form>
      ) : null}
    </>
  );
}
