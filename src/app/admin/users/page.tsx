import type { Metadata } from "next";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import { hasPerm } from "@/lib/access";
import { requireUser } from "@/lib/session";
import { ConfirmSubmit } from "@/components/confirm-submit";
import { Flash, PageIntro } from "@/components/ui";
import { first } from "@/lib/query";
import { deleteUser } from "@/server/people-actions";

export const metadata: Metadata = { title: "Users" };

export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const actor = await requireUser();
  const query = await searchParams;
  const users = await prisma.user.findMany({ include: { role: true }, orderBy: { name: "asc" } });
  return (
    <>
      <PageIntro kicker="Admin" title="Users" lede="Managers can edit accounts. Only administrators can change a role or delete a user.">
        {hasPerm(actor, "users.write") ? <Link className="btn btn-primary" href="/admin/users/new">New user</Link> : null}
      </PageIntro>
      <Flash notice={first(query.notice)} error={first(query.error)} />
      <div className="table-wrap card">
        <table className="data">
          <thead>
            <tr><th>Name</th><th>Email</th><th>Role</th><th>Title</th><th></th></tr>
          </thead>
          <tbody>
            {users.map((user) => (
              <tr key={user.id}>
                <td>{hasPerm(actor, "users.write") ? <Link href={`/admin/users/${user.id}`}>{user.name}</Link> : user.name}</td>
                <td>{user.email}</td>
                <td>{user.role.name}</td>
                <td>{user.title}</td>
                <td>
                  {hasPerm(actor, "users.delete") && user.id !== actor.id ? (
                    <form action={deleteUser}>
                      <input type="hidden" name="id" value={user.id} />
                      <ConfirmSubmit label="Delete" message={`Delete ${user.name}? Calls they own must be reassigned first.`} />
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
