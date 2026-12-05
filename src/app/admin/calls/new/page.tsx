import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { hasPerm } from "@/lib/access";
import { requireUser } from "@/lib/session";
import { CallForm } from "@/components/call-form";
import { Flash, PageIntro } from "@/components/ui";
import { first } from "@/lib/query";
import { createCall } from "@/server/call-actions";

export const metadata: Metadata = { title: "Log a call" };

export default async function AdminNewCallPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  if (!hasPerm(user, "calls.write")) redirect("/admin/calls?error=" + encodeURIComponent("You cannot create calls for other people."));
  const query = await searchParams;
  const owners = await prisma.user.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } });
  return (
    <>
      <PageIntro kicker="Admin" title="Log a call" lede="Assign the rep who should own the score and the inbox note." />
      <Flash notice={first(query.notice)} error={first(query.error)} />
      <CallForm action={createCall} submitLabel="Save and score" returnTo="admin" owners={owners} />
    </>
  );
}
