import { coachCall } from "./coach-run";
import { isCoachEnabled } from "./settings";
import { AppError } from "./errors";

export type JobPayload = Record<string, unknown>;

export async function runJobHandler(type: string, payload: JobPayload): Promise<{ message: string }> {
  if (type === "CALL_COACH") {
    const callId = typeof payload.callId === "string" ? payload.callId : "";
    if (!callId) throw new AppError("CALL_COACH requires a callId.");
    if (!(await isCoachEnabled())) {
      return { message: "Skipped. coachEnabled is off." };
    }
    const actorId = typeof payload.requestedBy === "string" ? payload.requestedBy : null;
    const result = await coachCall(callId, { actorId, notify: true });
    return { message: `Scored ${result.score} with ${result.present} of ${result.total} tracks present.` };
  }

  throw new AppError(
    "No handler is registered for " +
      type +
      ". Registered handlers: CALL_COACH. The coach uses talk-track keywords in this app and does not call a paid API.",
  );
}
