import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getCurrentUser, hasPerm } from "@/lib/session";
import { toCsv } from "@/lib/csv";
import { writeAudit } from "@/lib/audit";

export const dynamic = "force-dynamic";

export async function GET() {
  const user = await getCurrentUser();
  if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  if (!hasPerm(user, "export.calls")) {
    return NextResponse.json({ error: "You do not have permission to export calls." }, { status: 403 });
  }
  const rows = await prisma.call.findMany({
    include: { createdBy: true },
    orderBy: { happenedAt: "desc" },
  });
  const csv = toCsv(
    ["id", "account", "title", "score", "happenedAt", "owner", "summary"],
    rows.map((row) => [row.id, row.account, row.title, row.score, row.happenedAt.toISOString(), row.createdBy.name, row.summary]),
  );
  await writeAudit({ userId: user.id, action: "calls.export", entityType: "Call", meta: { count: rows.length } });
  return new NextResponse(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": 'attachment; filename="calls.csv"',
      "Cache-Control": "no-store",
    },
  });
}
