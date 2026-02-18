import { prisma } from "@/lib/prisma";

export async function createUpdateLog(params: {
  entityType: string;
  entityId: string;
  action: string;
  changedFields?: unknown;
  actor: string;
  note?: string;
}) {
  await prisma.updateLog.create({
    data: {
      entityType: params.entityType,
      entityId: params.entityId,
      action: params.action,
      changedFields: params.changedFields as never,
      actor: params.actor,
      note: params.note
    }
  });
}
