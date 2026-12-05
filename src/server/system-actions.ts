"use server";

import { prisma } from "@/lib/prisma";
import { hasPerm, requireUser } from "@/lib/session";
import { requireText, text } from "@/lib/validators";
import { go } from "@/lib/redirects";
import { writeAudit } from "@/lib/audit";
import { processPendingJobs } from "@/lib/jobs";
import { actionError } from "@/lib/errors";
import { splitKeywords } from "@/lib/coach";

function settingKey(value: string) {
  return /^[A-Za-z][A-Za-z0-9._-]{0,40}$/.test(value);
}

export async function saveSetting(formData: FormData) {
  const user = await requireUser();
  if (!hasPerm(user, "settings.write")) go("/admin/settings", "error", "You cannot change settings.");
  const key = text(formData.get("key"));
  const value = text(formData.get("value"));
  if (!settingKey(key)) go("/admin/settings", "error", "Setting keys use letters, numbers, dots, or dashes.");
  if (value.length > 2000) go("/admin/settings", "error", "That value is too long.");
  if (key === "coachEnabled" && value !== "true" && value !== "false") {
    go("/admin/settings", "error", "coachEnabled must be true or false.");
  }
  await prisma.setting.upsert({
    where: { key },
    update: { value },
    create: { key, value },
  });
  await writeAudit({ userId: user.id, action: "settings.update", entityType: "Setting", entityId: key, meta: { value } });
  go("/admin/settings", "notice", `${key} saved.`);
}

export async function deleteSetting(formData: FormData) {
  const user = await requireUser();
  if (!hasPerm(user, "settings.write")) go("/admin/settings", "error", "You cannot change settings.");
  const key = text(formData.get("key"));
  if (key === "coachEnabled" || key === "orgName") go("/admin/settings", "error", "That setting is required.");
  await prisma.setting.delete({ where: { key } });
  await writeAudit({ userId: user.id, action: "settings.delete", entityType: "Setting", entityId: key });
  go("/admin/settings", "notice", "Setting removed.");
}

export async function setCoach(formData: FormData) {
  const user = await requireUser();
  if (!hasPerm(user, "settings.write")) go("/admin", "error", "You cannot change the coach.");
  const value = text(formData.get("value")) === "true" ? "true" : "false";
  await prisma.setting.upsert({
    where: { key: "coachEnabled" },
    update: { value },
    create: { key: "coachEnabled", value },
  });
  await writeAudit({
    userId: user.id,
    action: "settings.update",
    entityType: "Setting",
    entityId: "coachEnabled",
    meta: { value },
  });
  go("/admin", "notice", value === "true" ? "Coach is on." : "Coach is off. New scores will wait.");
}

export async function runPendingJobs() {
  const user = await requireUser();
  if (!hasPerm(user, "jobs.manage")) go("/admin/jobs", "error", "You cannot run jobs.");
  let notice = "No pending jobs.";
  try {
    const summary = await processPendingJobs();
    await writeAudit({
      userId: user.id,
      action: "job.process",
      entityType: "Job",
      meta: { processed: summary.processed },
    });
    const failed = summary.jobs.filter((job) => job.status !== "completed").length;
    notice =
      summary.processed === 0
        ? "No pending jobs."
        : `Processed ${summary.processed} job(s)${failed ? `, ${failed} need attention` : ""}.`;
  } catch (error) {
    go("/admin/jobs", "error", actionError(error, "Could not run jobs."));
  }
  go("/admin/jobs", "notice", notice);
}

export async function retryJob(formData: FormData) {
  const user = await requireUser();
  if (!hasPerm(user, "jobs.manage")) go("/admin/jobs", "error", "You cannot retry jobs.");
  const id = text(formData.get("id"));
  const job = await prisma.job.findUnique({ where: { id } });
  if (!job) go("/admin/jobs", "error", "That job was not found.");
  await prisma.job.update({
    where: { id },
    data: { status: "pending", lastError: "", runAt: new Date(), attempts: 0 },
  });
  await writeAudit({ userId: user.id, action: "job.retry", entityType: "Job", entityId: id });
  go("/admin/jobs", "notice", "Job returned to the queue.");
}

export async function createNotification(formData: FormData) {
  const user = await requireUser();
  if (!hasPerm(user, "notifications.write")) go("/admin/notifications", "error", "You cannot send notifications.");
  const userId = text(formData.get("userId"));
  const title = requireText(text(formData.get("title")), "Title", 2, 120);
  const body = requireText(text(formData.get("body")), "Message", 2, 500);
  const href = text(formData.get("href"));
  if (!title.ok) go("/admin/notifications", "error", title.error);
  if (!body.ok) go("/admin/notifications", "error", body.error);
  if (href && (!href.startsWith("/") || href.startsWith("//"))) {
    go("/admin/notifications", "error", "Links must start with a single slash.");
  }
  const recipient = await prisma.user.findUnique({ where: { id: userId } });
  if (!recipient) go("/admin/notifications", "error", "Choose a person.");
  const row = await prisma.notification.create({
    data: { userId, title: title.value, body: body.value, href },
  });
  await writeAudit({ userId: user.id, action: "notification.create", entityType: "Notification", entityId: row.id });
  go("/admin/notifications", "notice", "Notification sent.");
}

export async function deleteNotification(formData: FormData) {
  const user = await requireUser();
  if (!hasPerm(user, "notifications.write")) go("/admin/notifications", "error", "You cannot delete notifications.");
  const id = text(formData.get("id"));
  await prisma.notification.delete({ where: { id } });
  await writeAudit({ userId: user.id, action: "notification.delete", entityType: "Notification", entityId: id });
  go("/admin/notifications", "notice", "Notification deleted.");
}

export async function saveTrack(formData: FormData) {
  const user = await requireUser();
  if (!hasPerm(user, "tracks.write")) go("/admin/tracks", "error", "You cannot edit talk tracks.");
  const id = text(formData.get("id"));
  const code = text(formData.get("code")).toLowerCase();
  const label = requireText(text(formData.get("label")), "Label", 2, 80);
  const keywordsRaw = text(formData.get("keywords"));
  const sortOrder = Number(text(formData.get("sortOrder")) || "0");
  if (!label.ok) go("/admin/tracks", "error", label.error);
  if (!/^([a-z][a-z0-9_]{1,30})$/.test(code)) {
    go("/admin/tracks", "error", "Code must be lowercase letters, numbers, or underscores.");
  }
  const keywords = splitKeywords(keywordsRaw);
  if (keywords.length === 0) go("/admin/tracks", "error", "Add at least one keyword, one per line.");
  if (!Number.isInteger(sortOrder) || sortOrder < 0 || sortOrder > 100) {
    go("/admin/tracks", "error", "Sort order must be a whole number from 0 to 100.");
  }
  const data = { code, label: label.value, keywords: keywords.join("\n"), sortOrder };
  try {
    if (id) {
      await prisma.talkTrack.update({ where: { id }, data });
      await writeAudit({ userId: user.id, action: "track.update", entityType: "TalkTrack", entityId: id });
    } else {
      const created = await prisma.talkTrack.create({ data });
      await writeAudit({ userId: user.id, action: "track.create", entityType: "TalkTrack", entityId: created.id });
    }
  } catch (error) {
    go("/admin/tracks", "error", actionError(error, "Could not save that talk track."));
  }
  go("/admin/tracks", "notice", "Talk track saved. Score a call again to use the new keywords.");
}

export async function deleteTrack(formData: FormData) {
  const user = await requireUser();
  if (!hasPerm(user, "tracks.write")) go("/admin/tracks", "error", "You cannot edit talk tracks.");
  const id = text(formData.get("id"));
  const count = await prisma.talkTrack.count();
  if (count <= 1) go("/admin/tracks", "error", "Keep at least one talk track so the score has a denominator.");
  await prisma.talkTrack.delete({ where: { id } });
  await writeAudit({ userId: user.id, action: "track.delete", entityType: "TalkTrack", entityId: id });
  go("/admin/tracks", "notice", "Talk track removed. Existing scores stay until the next coach run.");
}
