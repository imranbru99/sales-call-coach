"use server";

import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { requireUser, setSession } from "@/lib/session";
import { THEMES, TIMEZONES } from "@/lib/constants";
import { oneOf, parsePassword, requireText, text } from "@/lib/validators";
import { go } from "@/lib/redirects";
import { writeAudit } from "@/lib/audit";

export async function updateProfile(formData: FormData) {
  const user = await requireUser();
  const name = requireText(text(formData.get("name")), "Name", 2, 80);
  const title = text(formData.get("title"));
  const timezone = oneOf(text(formData.get("timezone")), TIMEZONES, "timezone");
  const theme = oneOf(text(formData.get("theme")), THEMES, "theme");
  if (!name.ok) go("/profile", "error", name.error);
  if (title.length > 80) go("/profile", "error", "Title must be 80 characters or fewer.");
  if (!timezone.ok) go("/profile", "error", timezone.error);
  if (!theme.ok) go("/profile", "error", theme.error);

  let passwordHash = user.passwordHash;
  const nextPassword = text(formData.get("password"));
  if (nextPassword) {
    const current = text(formData.get("current"));
    const matches = await bcrypt.compare(current, user.passwordHash);
    if (!matches) go("/profile", "error", "Current password is wrong.");
    const parsed = parsePassword(nextPassword);
    if (!parsed.ok) go("/profile", "error", parsed.error);
    const confirm = text(formData.get("confirm"));
    if (parsed.value !== confirm) go("/profile", "error", "Passwords do not match.");
    passwordHash = await bcrypt.hash(parsed.value, 10);
  }

  const updated = await prisma.user.update({
    where: { id: user.id },
    data: { name: name.value, title, timezone: timezone.value, theme: theme.value, passwordHash },
    include: { role: true },
  });
  await setSession(updated);
  await writeAudit({ userId: user.id, action: "profile.update", entityType: "User", entityId: user.id });
  go("/profile", "notice", "Profile saved.");
}

export async function markNotificationRead(formData: FormData) {
  const user = await requireUser();
  const id = text(formData.get("id"));
  await prisma.notification.updateMany({
    where: { id, userId: user.id },
    data: { read: true },
  });
  go("/notifications", "notice", "Marked as read.");
}

export async function markAllNotificationsRead() {
  const user = await requireUser();
  await prisma.notification.updateMany({
    where: { userId: user.id, read: false },
    data: { read: true },
  });
  go("/notifications", "notice", "Inbox cleared.");
}
