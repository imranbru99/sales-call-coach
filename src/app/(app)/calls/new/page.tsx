import type { Metadata } from "next";
import { CallForm } from "@/components/call-form";
import { Flash, PageIntro } from "@/components/ui";
import { first } from "@/lib/query";
import { hasPerm, requireUser } from "@/lib/session";
import { prisma } from "@/lib/prisma";
import { createCall } from "@/server/call-actions";

export const metadata: Metadata = { title: "Log a call" };

export default async function NewCallPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const query = await searchParams;
  const owners = hasPerm(user, "calls.write")
    ? await prisma.user.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } })
    : undefined;
  return (
    <>
      <PageIntro kicker="Desk" title="Log a call" lede="Paste the transcript. If the coach is on, saving writes the score and the summary." />
      <Flash notice={first(query.notice)} error={first(query.error)} />
      <CallForm action={createCall} submitLabel="Save and score" returnTo="desk" owners={owners} />
    </>
  );
}
