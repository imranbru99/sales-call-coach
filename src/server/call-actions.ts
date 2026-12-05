"use server";

import { prisma } from "@/lib/prisma";
import { canDeleteAction, canDeleteCall, canEditAction, canEditCall } from "@/lib/access";
import { hasPerm, requireUser } from "@/lib/session";
import { parseActionStatus, parseCallForm, parseDateOnly, requireText, text } from "@/lib/validators";
import { go } from "@/lib/redirects";
import { writeAudit } from "@/lib/audit";
import { actionError } from "@/lib/errors";
import { coachCall } from "@/lib/coach-run";
import { isCoachEnabled } from "@/lib/settings";
import { enqueueJob } from "@/lib/jobs";

function wantsAdmin(formData: FormData, admin: boolean) {
  return text(formData.get("returnTo")) === "admin" && admin;
}

function callListPath(formData: FormData, admin: boolean) {
  return wantsAdmin(formData, admin) ? "/admin/calls" : "/calls";
}

function callDetailPath(formData: FormData, admin: boolean, id: string) {
  return `${callListPath(formData, admin)}/${id}`;
}

async function scoreIfEnabled(callId: string, actorId: string, path: string, saved: string) {
  if (!(await isCoachEnabled())) {
    go(path, "notice", `${saved} Coaching is off, so the score was left unchanged.`);
  }
  try {
    await coachCall(callId, { actorId, notify: true });
  } catch (error) {
    go(path, "error", actionError(error, "The call was saved, but scoring failed."));
  }
  go(path, "notice", `${saved} The coach scored the talk tracks.`);
}

export async function createCall(formData: FormData) {
  const user = await requireUser();
  const admin = hasPerm(user, "admin.access");
  const back = wantsAdmin(formData, admin) ? "/admin/calls/new" : "/calls/new";
  const parsed = parseCallForm(formData);
  if (!parsed.ok) go(back, "error", parsed.error);

  let createdById = user.id;
  const requested = text(formData.get("createdById"));
  if (requested && requested !== user.id) {
    if (!hasPerm(user, "calls.write")) go(back, "error", "You can only log calls for yourself.");
    const owner = await prisma.user.findUnique({ where: { id: requested } });
    if (!owner) go(back, "error", "Choose a valid owner.");
    createdById = owner.id;
  }

  const call = await prisma.call.create({
    data: { ...parsed.value, createdById, summary: "", score: 0 },
  });
  await writeAudit({
    userId: user.id,
    action: "call.create",
    entityType: "Call",
    entityId: call.id,
    meta: { account: call.account },
  });
  await scoreIfEnabled(call.id, user.id, callDetailPath(formData, admin, call.id), "Call saved.");
}

export async function updateCall(formData: FormData) {
  const user = await requireUser();
  const admin = hasPerm(user, "admin.access");
  const id = text(formData.get("id"));
  const existing = await prisma.call.findUnique({ where: { id } });
  const back = `/calls/${id}/edit${wantsAdmin(formData, admin) ? "?from=admin" : ""}`;
  if (!existing) go(callListPath(formData, admin), "error", "That call was not found.");
  if (!canEditCall(user, existing)) go(callListPath(formData, admin), "error", "You cannot edit that call.");

  const parsed = parseCallForm(formData);
  if (!parsed.ok) go(back, "error", parsed.error);

  let createdById = existing.createdById;
  const requested = text(formData.get("createdById"));
  if (requested && requested !== existing.createdById) {
    if (!hasPerm(user, "calls.write")) go(back, "error", "You cannot reassign this call.");
    const owner = await prisma.user.findUnique({ where: { id: requested } });
    if (!owner) go(back, "error", "Choose a valid owner.");
    createdById = owner.id;
  }

  await prisma.call.update({ where: { id }, data: { ...parsed.value, createdById } });
  await writeAudit({ userId: user.id, action: "call.update", entityType: "Call", entityId: id });
  await scoreIfEnabled(id, user.id, callDetailPath(formData, admin, id), "Call updated.");
}

export async function deleteCall(formData: FormData) {
  const user = await requireUser();
  const admin = hasPerm(user, "admin.access");
  const id = text(formData.get("id"));
  const list = callListPath(formData, admin);
  const existing = await prisma.call.findUnique({ where: { id } });
  if (!existing) go(list, "error", "That call was not found.");
  if (!canDeleteCall(user, existing)) go(list, "error", "You cannot delete that call.");
  await prisma.call.delete({ where: { id } });
  await writeAudit({ userId: user.id, action: "call.delete", entityType: "Call", entityId: id, meta: { account: existing.account } });
  go(list, "notice", "Call deleted.");
}

export async function scoreCallNow(formData: FormData) {
  const user = await requireUser();
  const admin = hasPerm(user, "admin.access");
  const id = text(formData.get("id"));
  const existing = await prisma.call.findUnique({ where: { id } });
  const list = callListPath(formData, admin);
  if (!existing) go(list, "error", "That call was not found.");
  if (!canEditCall(user, existing)) go(list, "error", "You cannot score that call.");
  const path = callDetailPath(formData, admin, id);
  if (!(await isCoachEnabled())) {
    go(path, "error", "Coaching is off. An administrator can turn coachEnabled back on.");
  }
  let result: Awaited<ReturnType<typeof coachCall>>;
  try {
    result = await coachCall(id, { actorId: user.id, notify: true });
  } catch (error) {
    go(path, "error", actionError(error, "Could not score that call."));
  }
  go(path, "notice", `Scored ${result.score}. ${result.present} of ${result.total} tracks are present.`);
}

export async function enqueueCoach(formData: FormData) {
  const user = await requireUser();
  const admin = hasPerm(user, "admin.access");
  const id = text(formData.get("callId")) || text(formData.get("id"));
  const fromJobs = text(formData.get("returnTo")) === "jobs";
  const back = fromJobs ? "/admin/jobs" : callDetailPath(formData, admin, id);
  if (fromJobs && !hasPerm(user, "jobs.manage")) go("/admin/jobs", "error", "You cannot queue jobs.");
  const existing = await prisma.call.findUnique({ where: { id } });
  if (!existing) go(fromJobs ? "/admin/jobs" : callListPath(formData, admin), "error", "Choose a call.");
  if (!fromJobs && !canEditCall(user, existing) && !hasPerm(user, "jobs.manage")) {
    go(callListPath(formData, admin), "error", "You cannot queue that call.");
  }
  await enqueueJob("CALL_COACH", { callId: id, requestedBy: user.id }, user.id);
  go(back, "notice", "CALL_COACH queued. Run it from Admin, Jobs, or with npm run jobs.");
}

export async function createAction(formData: FormData) {
  const user = await requireUser();
  const admin = hasPerm(user, "admin.access");
  const callId = text(formData.get("callId"));
  const call = await prisma.call.findUnique({ where: { id: callId } });
  const list = callListPath(formData, admin);
  if (!call) go(list, "error", "That call was not found.");
  if (!canEditCall(user, call) && !hasPerm(user, "actions.write")) {
    go(list, "error", "You cannot add action items to that call.");
  }
  const path = callDetailPath(formData, admin, callId);
  const title = requireText(text(formData.get("title")), "Action", 2, 180);
  const due = parseDateOnly(text(formData.get("dueOn")));
  const status = parseActionStatus(text(formData.get("status")) || "open");
  if (!title.ok) go(path, "error", title.error);
  if (!due.ok) go(path, "error", due.error);
  if (!status.ok) go(path, "error", status.error);

  let ownerId: string | null = user.id;
  const requested = text(formData.get("ownerId"));
  if (requested) {
    if (!hasPerm(user, "actions.write") && requested !== user.id) {
      go(path, "error", "You can only assign an action item to yourself.");
    }
    const owner = await prisma.user.findUnique({ where: { id: requested } });
    if (!owner) go(path, "error", "Choose a valid owner.");
    ownerId = owner.id;
  }

  const row = await prisma.actionItem.create({
    data: { callId, title: title.value, dueOn: due.value, status: status.value, ownerId },
  });
  await writeAudit({ userId: user.id, action: "action.create", entityType: "ActionItem", entityId: row.id });
  go(path, "notice", "Action item saved.");
}

function actionBack(formData: FormData, admin: boolean, callId: string) {
  const returnTo = text(formData.get("returnTo"));
  if (returnTo === "admin-actions") return "/admin/actions";
  if (returnTo === "desk-actions" || returnTo === "actions") return "/actions";
  if (returnTo === "admin" && admin) return `/admin/calls/${callId}`;
  return `/calls/${callId}`;
}

export async function updateAction(formData: FormData) {
  const user = await requireUser();
  const admin = hasPerm(user, "admin.access");
  const id = text(formData.get("id"));
  const existing = await prisma.actionItem.findUnique({ where: { id }, include: { call: true } });
  if (!existing) go(admin ? "/admin/actions" : "/actions", "error", "That action item was not found.");
  const path = actionBack(formData, admin, existing.callId);
  if (!canEditAction(user, existing)) go(path, "error", "You cannot edit that action item.");

  const title = requireText(text(formData.get("title")) || existing.title, "Action", 2, 180);
  const due = parseDateOnly(text(formData.get("dueOn")));
  const status = parseActionStatus(text(formData.get("status")) || existing.status);
  if (!title.ok) go(path, "error", title.error);
  if (!due.ok) go(path, "error", due.error);
  if (!status.ok) go(path, "error", status.error);

  let ownerId = existing.ownerId;
  if (formData.has("ownerId")) {
    const requested = text(formData.get("ownerId"));
    if (!requested) {
      ownerId = null;
    } else if (requested !== existing.ownerId) {
      if (!hasPerm(user, "actions.write") && requested !== user.id) {
        go(path, "error", "You can only assign an action item to yourself.");
      }
      const owner = await prisma.user.findUnique({ where: { id: requested } });
      if (!owner) go(path, "error", "Choose a valid owner.");
      ownerId = owner.id;
    }
  }

  await prisma.actionItem.update({
    where: { id },
    data: { title: title.value, dueOn: due.value, status: status.value, ownerId },
  });
  await writeAudit({ userId: user.id, action: "action.update", entityType: "ActionItem", entityId: id });
  go(path, "notice", "Action item updated.");
}

export async function deleteAction(formData: FormData) {
  const user = await requireUser();
  const admin = hasPerm(user, "admin.access");
  const id = text(formData.get("id"));
  const existing = await prisma.actionItem.findUnique({ where: { id }, include: { call: true } });
  if (!existing) go(admin ? "/admin/actions" : "/actions", "error", "That action item was not found.");
  const path = actionBack(formData, admin, existing.callId);
  if (!canDeleteAction(user, existing)) go(path, "error", "You cannot delete that action item.");
  await prisma.actionItem.delete({ where: { id } });
  await writeAudit({ userId: user.id, action: "action.delete", entityType: "ActionItem", entityId: id });
  go(path, "notice", "Action item deleted.");
}
