import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, hasPerm } from "@/lib/session";
import { toCsv } from "@/lib/csv";
import { writeAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  if (!hasPerm(user, "export.actions")) {
    return NextResponse.json({ error: "You do not have permission to export action items." }, { status: 403 });
  }
  const rows = await prisma.actionItem.findMany({
    include: { call: true, owner: true },
    orderBy: { createdAt: "desc" },
  });
  const csv = toCsv(
    ["id", "account", "call", "title", "owner", "dueOn", "status"],
    rows.map((row) => [
      row.id,
      row.call.account,
      row.call.title,
      row.title,
      row.owner?.name || "",
      row.dueOn ? row.dueOn.toISOString().slice(0, 10) : "",
      row.status,
    ]),
  );
  await writeAudit({ userId: user.id, action: "actions.export", entityType: "ActionItem", meta: { count: rows.length } });
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="action-items.csv"',
      "Cache-Control": "no-store",
    },
  });
}
