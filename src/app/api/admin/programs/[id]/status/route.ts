import { ProgramStatus } from "@prisma/client";
import { requireAdmin } from "@/lib/admin-auth";
import { jsonError, jsonOk } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { parseProgramId } from "@/lib/serializers";
import { createUpdateLog } from "@/lib/update-log";

export async function PATCH(
  request: Request,
  context: {
    params: Promise<{ id: string }>;
  }
) {
  const admin = await requireAdmin(request);
  if (admin instanceof Response) return admin;

  const { id: rawId } = await context.params;
  const id = parseProgramId(rawId);
  if (!id) return jsonError("Invalid program id");

  const body = (await request.json().catch(() => null)) as { status?: string } | null;
  const statusRaw = body?.status?.toUpperCase();
  if (!statusRaw || !["DRAFT", "PUBLISHED"].includes(statusRaw)) {
    return jsonError("status must be DRAFT or PUBLISHED");
  }
  const status = statusRaw as ProgramStatus;

  const program = await prisma.program.update({
    where: { id },
    data: { status }
  });

  await createUpdateLog({
    entityType: "program",
    entityId: String(id),
    action: "STATUS_CHANGE",
    changedFields: { status },
    actor: admin.actor
  });

  return jsonOk(program);
}
