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

  const body = (await request.json().catch(() => null)) as
    | { verified?: boolean; verifiedBy?: string; note?: string }
    | null;

  if (typeof body?.verified !== "boolean") {
    return jsonError("verified must be boolean");
  }

  const now = new Date();
  const program = await prisma.program.update({
    where: { id },
    data: {
      verified: body.verified,
      verifiedAt: body.verified ? now : null,
      verifiedBy: body.verified ? body.verifiedBy?.trim() || admin.actor : null,
      lastCheckedAt: now
    }
  });

  await createUpdateLog({
    entityType: "program",
    entityId: String(id),
    action: "VERIFY_CHANGE",
    changedFields: {
      verified: body.verified,
      verifiedBy: body.verifiedBy?.trim() || admin.actor
    },
    actor: admin.actor,
    note: body.note
  });

  return jsonOk(program);
}
