"use server";

import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { hasPerm, requireUser } from "@/lib/session";
import { ADMIN_ROLE_LOCK, SYSTEM_ROLE_KEYS } from "@/lib/constants";
import { parseEmail, parsePassword, requireText, text } from "@/lib/validators";
import { go } from "@/lib/redirects";
import { writeAudit } from "@/lib/audit";
import { AppError, actionError } from "@/lib/errors";

async function keepAnAdmin(userId: string, nextRoleKey: string | null) {
  const current = await prisma.user.findUnique({ where: { id: userId }, include: { role: true } });
  if (!current || current.role.key !== "ADMIN") return;
  if (nextRoleKey === "ADMIN") return;
  const others = await prisma.user.count({ where: { role: { key: "ADMIN" }, NOT: { id: userId } } });
  if (others === 0) throw new AppError("The workspace needs at least one administrator.");
}

export async function createUser(formData: FormData) {
  const actor = await requireUser();
  if (!hasPerm(actor, "users.write")) go("/admin/users", "error", "You cannot create users.");
  const name = requireText(text(formData.get("name")), "Name", 2, 80);
  const email = parseEmail(text(formData.get("email")));
  const password = parsePassword(text(formData.get("password")));
  const title = text(formData.get("title"));
  if (!name.ok) go("/admin/users/new", "error", name.error);
  if (!email.ok) go("/admin/users/new", "error", email.error);
  if (!password.ok) go("/admin/users/new", "error", password.error);
  if (title.length > 80) go("/admin/users/new", "error", "Title must be 80 characters or fewer.");

  let roleId = text(formData.get("roleId"));
  if (!hasPerm(actor, "users.roles")) {
    const member = await prisma.role.findUnique({ where: { key: "USER" } });
    if (!member) go("/admin/users/new", "error", "The rep role is missing.");
    roleId = member.id;
  }
  const role = await prisma.role.findUnique({ where: { id: roleId } });
  if (!role) go("/admin/users/new", "error", "Choose a valid role.");

  try {
    const user = await prisma.user.create({
      data: {
        name: name.value,
        email: email.value,
        passwordHash: await bcrypt.hash(password.value, 10),
        roleId: role.id,
        title,
      },
    });
    await writeAudit({
      userId: actor.id,
      action: "user.create",
      entityType: "User",
      entityId: user.id,
      meta: { role: role.key },
    });
  } catch (error) {
    go("/admin/users/new", "error", actionError(error, "Could not create that user."));
  }
  go("/admin/users", "notice", "User created.");
}

export async function updateUser(formData: FormData) {
  const actor = await requireUser();
  if (!hasPerm(actor, "users.write")) go("/admin/users", "error", "You cannot edit users.");
  const id = text(formData.get("id"));
  const back = `/admin/users/${id}`;
  const existing = await prisma.user.findUnique({ where: { id }, include: { role: true } });
  if (!existing) go("/admin/users", "error", "That user was not found.");

  const name = requireText(text(formData.get("name")), "Name", 2, 80);
  const email = parseEmail(text(formData.get("email")));
  const title = text(formData.get("title"));
  if (!name.ok) go(back, "error", name.error);
  if (!email.ok) go(back, "error", email.error);
  if (title.length > 80) go(back, "error", "Title must be 80 characters or fewer.");

  let roleId = existing.roleId;
  const requestedRole = text(formData.get("roleId"));
  if (requestedRole && requestedRole !== existing.roleId) {
    if (!hasPerm(actor, "users.roles")) go(back, "error", "Only administrators can change roles.");
    const role = await prisma.role.findUnique({ where: { id: requestedRole } });
    if (!role) go(back, "error", "Choose a valid role.");
    try {
      await keepAnAdmin(existing.id, role.key);
    } catch (error) {
      go(back, "error", actionError(error, "Could not change that role."));
    }
    roleId = role.id;
  }

  let passwordHash = existing.passwordHash;
  const nextPassword = text(formData.get("password"));
  if (nextPassword) {
    const parsed = parsePassword(nextPassword);
    if (!parsed.ok) go(back, "error", parsed.error);
    passwordHash = await bcrypt.hash(parsed.value, 10);
  }

  try {
    await prisma.user.update({
      where: { id },
      data: { name: name.value, email: email.value, title, roleId, passwordHash },
    });
    await writeAudit({
      userId: actor.id,
      action: "user.update",
      entityType: "User",
      entityId: id,
      meta: { roleChanged: roleId !== existing.roleId },
    });
  } catch (error) {
    go(back, "error", actionError(error, "Could not update that user."));
  }
  go("/admin/users", "notice", "User updated.");
}

export async function deleteUser(formData: FormData) {
  const actor = await requireUser();
  if (!hasPerm(actor, "users.delete")) go("/admin/users", "error", "Only administrators can delete users.");
  const id = text(formData.get("id"));
  if (id === actor.id) go("/admin/users", "error", "You cannot delete your own account.");
  const existing = await prisma.user.findUnique({ where: { id } });
  if (!existing) go("/admin/users", "error", "That user was not found.");
  const calls = await prisma.call.count({ where: { createdById: id } });
  if (calls > 0) {
    go("/admin/users", "error", "Reassign calls owned by this person before deleting the account.");
  }
  try {
    await keepAnAdmin(id, null);
    await prisma.user.delete({ where: { id } });
    await writeAudit({ userId: actor.id, action: "user.delete", entityType: "User", entityId: id });
  } catch (error) {
    go("/admin/users", "error", actionError(error, "Could not delete that user."));
  }
  go("/admin/users", "notice", "User deleted.");
}

export async function createRole(formData: FormData) {
  const actor = await requireUser();
  if (!hasPerm(actor, "roles.write")) go("/admin/roles", "error", "Only administrators can change roles.");
  const key = text(formData.get("key")).toUpperCase();
  const name = requireText(text(formData.get("name")), "Name", 2, 60);
  const description = requireText(text(formData.get("description")), "Description", 2, 240);
  if (!/^[A-Z][A-Z0-9_]{1,30}$/.test(key)) {
    go("/admin/roles", "error", "Role key must be uppercase letters, numbers, or underscores.");
  }
  if (!name.ok) go("/admin/roles", "error", name.error);
  if (!description.ok) go("/admin/roles", "error", description.error);
  try {
    const role = await prisma.role.create({ data: { key, name: name.value, description: description.value } });
    await writeAudit({ userId: actor.id, action: "role.create", entityType: "Role", entityId: role.id });
  } catch (error) {
    go("/admin/roles", "error", actionError(error, "Could not create that role."));
  }
  go("/admin/roles", "notice", "Role created. Assign permissions on the role.");
}

export async function updateRole(formData: FormData) {
  const actor = await requireUser();
  if (!hasPerm(actor, "roles.write")) go("/admin/roles", "error", "Only administrators can change roles.");
  const id = text(formData.get("id"));
  const role = await prisma.role.findUnique({ where: { id } });
  if (!role) go("/admin/roles", "error", "That role was not found.");
  const name = requireText(text(formData.get("name")), "Name", 2, 60);
  const description = requireText(text(formData.get("description")), "Description", 2, 240);
  if (!name.ok) go("/admin/roles", "error", name.error);
  if (!description.ok) go("/admin/roles", "error", description.error);
  const permissionIds = formData.getAll("permissionId").filter((value): value is string => typeof value === "string");
  const permissions = await prisma.permission.findMany({ where: { id: { in: permissionIds } } });
  if (role.key === "ADMIN") {
    const keys = new Set(permissions.map((item) => item.key));
    const missing = ADMIN_ROLE_LOCK.filter((key) => !keys.has(key));
    if (missing.length) {
      go("/admin/roles", "error", `The administrator role must keep ${missing.join(", ")}.`);
    }
  }
  await prisma.$transaction([
    prisma.role.update({ where: { id }, data: { name: name.value, description: description.value } }),
    prisma.rolePermission.deleteMany({ where: { roleId: id } }),
    ...(permissions.length
      ? [
          prisma.rolePermission.createMany({
            data: permissions.map((permission) => ({ roleId: id, permissionId: permission.id })),
          }),
        ]
      : []),
  ]);
  await writeAudit({ userId: actor.id, action: "role.update", entityType: "Role", entityId: id });
  go("/admin/roles", "notice", "Role updated.");
}

export async function deleteRole(formData: FormData) {
  const actor = await requireUser();
  if (!hasPerm(actor, "roles.write")) go("/admin/roles", "error", "Only administrators can change roles.");
  const id = text(formData.get("id"));
  const role = await prisma.role.findUnique({ where: { id }, include: { _count: { select: { users: true } } } });
  if (!role) go("/admin/roles", "error", "That role was not found.");
  if (SYSTEM_ROLE_KEYS.includes(role.key)) go("/admin/roles", "error", "Built-in roles stay in place.");
  if (role._count.users > 0) go("/admin/roles", "error", "Move people off this role before deleting it.");
  await prisma.role.delete({ where: { id } });
  await writeAudit({ userId: actor.id, action: "role.delete", entityType: "Role", entityId: id });
  go("/admin/roles", "notice", "Role deleted.");
}
