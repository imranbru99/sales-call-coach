import { prisma } from "./prisma";
import { coachTranscript } from "./coach";
import { isCoachEnabled } from "./settings";
import { writeAudit } from "./audit";
import { AppError } from "./errors";

export async function coachCall(
  callId: string,
  options: { actorId?: string | null; notify?: boolean } = {},
) {
  if (!(await isCoachEnabled())) {
    throw new AppError("Coaching is off. Turn coachEnabled on before scoring calls.");
  }
  const call = await prisma.call.findUnique({ where: { id: callId } });
  if (!call) throw new AppError("That call was not found.");
  const tracks = await prisma.talkTrack.findMany({ orderBy: [{ sortOrder: "asc" }, { label: "asc" }] });
  if (tracks.length === 0) throw new AppError("Add at least one talk track before scoring.");

  const result = coachTranscript(call.transcript, tracks);
  await prisma.$transaction([
    prisma.callHit.deleteMany({ where: { callId } }),
    prisma.callHit.createMany({
      data: result.hits.map((hit) => ({
        callId,
        trackId: hit.trackId,
        present: hit.present,
        excerpt: hit.excerpt,
      })),
    }),
    prisma.call.update({
      where: { id: callId },
      data: { summary: result.summary, score: result.score },
    }),
  ]);
  await writeAudit({
    userId: options.actorId,
    action: "call.coach",
    entityType: "Call",
    entityId: callId,
    meta: { score: result.score, present: result.present, total: result.total },
  });
  if (options.notify) {
    const missing = result.hits.filter((hit) => !hit.present).map((hit) => hit.label);
    await prisma.notification.create({
      data: {
        userId: call.createdById,
        title: `${call.account} scored ${result.score}`,
        body:
          missing.length === 0
            ? `All ${result.total} talk tracks are present.`
            : `${result.present} of ${result.total} talk tracks are present. Missing: ${missing.join(", ")}.`,
        href: `/calls/${callId}`,
      },
    });
  }
  return result;
}
