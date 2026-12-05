import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { canEditCall, callScope, hasPerm } from "@/lib/access";
import { requireUser } from "@/lib/session";
import { CallForm } from "@/components/call-form";
import { Flash, PageIntro } from "@/components/ui";
import { first } from "@/lib/query";
import { updateCall } from "@/server/call-actions";

export const metadata: Metadata = { title: "Edit call" };

export default async function EditCallPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const query = await searchParams;
  const call = await prisma.call.findFirst({ where: { id, AND: [callScope(user)] } });
  if (!call || !canEditCall(user, call)) notFound();
  const owners = hasPerm(user, "calls.write")
    ? await prisma.user.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true } })
    : undefined;
  const returnTo = first(query.from) === "admin" ? "admin" : "desk";
  return (
    <>
      <PageIntro kicker={call.account} title="Edit transcript" lede="Saving again runs the coach when coachEnabled is on." />
      <Flash notice={first(query.notice)} error={first(query.error)} />
      <CallForm action={updateCall} submitLabel="Save and score" returnTo={returnTo} call={call} owners={owners} />
    </>
  );
}
