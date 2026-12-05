import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { PageIntro } from "@/components/ui";

export const metadata: Metadata = { title: "Permissions" };

export default async function PermissionsPage() {
  await requireUser();
  const permissions = await prisma.permission.findMany({
    orderBy: { key: "asc" },
    include: { roles: { include: { role: true } } },
  });
  return (
    <>
      <PageIntro kicker="Admin" title="Permissions" lede="These rows are the source of truth. Pages and actions check them. Hiding a button is not the control." />
      <div className="table-wrap card">
        <table className="data">
          <thead>
            <tr><th>Key</th><th>What it allows</th><th>Roles</th></tr>
          </thead>
          <tbody>
            {permissions.map((permission) => (
              <tr key={permission.id}>
                <td>{permission.key}</td>
                <td>{permission.description}</td>
                <td>{permission.roles.map((row) => row.role.key).sort().join(", ")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
