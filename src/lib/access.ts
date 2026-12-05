import type { Prisma } from "@prisma/client";

export const userInclude = {
  role: {
    include: {
      permissions: { include: { permission: true } },
    },
  },
} satisfies Prisma.UserInclude;

export type SessionUser = Prisma.UserGetPayload<{ include: typeof userInclude }>;

export function hasPerm(user: SessionUser, key: string) {
  return user.role.permissions.some((row) => row.permission.key === key);
}

export function callScope(user: SessionUser): Prisma.CallWhereInput {
  if (hasPerm(user, "calls.read") || hasPerm(user, "admin.access")) return {};
  return { createdById: user.id };
}

export function canEditCall(user: SessionUser, call: { createdById: string }) {
  if (hasPerm(user, "calls.write")) return true;
  return call.createdById === user.id;
}

export function canDeleteCall(user: SessionUser, call: { createdById: string }) {
  if (hasPerm(user, "calls.delete")) return true;
  return call.createdById === user.id;
}

export function canEditAction(
  user: SessionUser,
  action: { ownerId: string | null; call: { createdById: string } },
) {
  if (hasPerm(user, "actions.write")) return true;
  if (action.ownerId === user.id) return true;
  return action.call.createdById === user.id;
}

export function canDeleteAction(
  user: SessionUser,
  action: { call: { createdById: string } },
) {
  if (hasPerm(user, "actions.delete")) return true;
  return action.call.createdById === user.id;
}
