import type { Metadata } from "next";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/session";
import { PageIntro } from "@/components/ui";
import { formatWhen } from "@/lib/format";

export const metadata: Metadata = { title: "Audit" };

export default async function AuditPage() {
  await requireUser();
  const rows = await prisma.auditLog.findMany({
    include: { user: true },
    orderBy: { createdAt: "desc" },
    take: 150,
  });
  return (
    <>
      <PageIntro kicker="Admin" title="Audit log" lede="Append-only. Sign-ins, scores, role edits, and exports land here." />
      <div className="table-wrap card">
        <table className="data">
          <thead>
            <tr><th>When</th><th>Who</th><th>Action</th><th>Entity</th><th>Detail</th></tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.id}>
                <td>{formatWhen(row.createdAt)}</td>
                <td>{row.user?.name || "System"}</td>
                <td>{row.action}</td>
                <td>{row.entityType} {row.entityId}</td>
                <td>{row.meta}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
