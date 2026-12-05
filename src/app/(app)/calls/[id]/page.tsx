import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { canDeleteCall, canEditCall, callScope, hasPerm } from "@/lib/access";
import { requireUser } from "@/lib/session";
import { CallDetail, callDetailInclude } from "@/components/call-detail";
import { Flash, PageIntro } from "@/components/ui";
import { first } from "@/lib/query";
import { isCoachEnabled } from "@/lib/settings";

export const metadata: Metadata = { title: "Call" };

export default async function CallPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const query = await searchParams;
  const call = await prisma.call.findFirst({
    where: { id, AND: [callScope(user)] },
    include: callDetailInclude,
  });
  if (!call) notFound();
  const [coachOn, owners] = await Promise.all([
    isCoachEnabled(),
    prisma.user.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } }),
  ]);
  return (
    <>
      <PageIntro kicker={call.account} title={call.title} lede="Score, summary, the lines that hit, and the follow-ups saved on this call." />
      <Flash notice={first(query.notice)} error={first(query.error)} />
      <CallDetail
        call={call}
        coachOn={coachOn}
        canEdit={canEditCall(user, call)}
        canDelete={canDeleteCall(user, call)}
        canQueue={canEditCall(user, call) || hasPerm(user, "jobs.manage")}
        returnTo="desk"
        owners={owners}
      />
    </>
  );
}
