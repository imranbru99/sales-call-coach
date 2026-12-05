import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { canDeleteCall, canEditCall, hasPerm } from "@/lib/access";
import { requireUser } from "@/lib/session";
import { CallDetail, callDetailInclude } from "@/components/call-detail";
import { Flash, PageIntro } from "@/components/ui";
import { first } from "@/lib/query";
import { isCoachEnabled } from "@/lib/settings";

export const metadata: Metadata = { title: "Call" };

export default async function AdminCallPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const query = await searchParams;
  const call = await prisma.call.findUnique({ where: { id }, include: callDetailInclude });
  if (!call) notFound();
  const [coachOn, owners] = await Promise.all([
    isCoachEnabled(),
    prisma.user.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  return (
    <>
      <PageIntro kicker={call.account} title={call.title} />
      <Flash notice={first(query.notice)} error={first(query.error)} />
      <CallDetail
        call={call}
        coachOn={coachOn}
        canEdit={canEditCall(user, call)}
        canDelete={canDeleteCall(user, call)}
        canQueue={hasPerm(user, "jobs.manage") || canEditCall(user, call)}
        returnTo="admin"
        owners={owners}
      />
    </>
  );
}
