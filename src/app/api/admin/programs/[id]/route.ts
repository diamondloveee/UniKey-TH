import { requireAdmin } from "@/lib/admin-auth";
import { parseDateOrNull, parseProgramStatus, toOptionalString } from "@/lib/admin-validators";
import { jsonError, jsonOk } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { parseProgramId } from "@/lib/serializers";
import { createUpdateLog } from "@/lib/update-log";

export async function GET(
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

  const program = await prisma.program.findUnique({
    where: { id },
    include: {
      requirements: {
        orderBy: { id: "asc" }
      },
      sources: {
        orderBy: { id: "desc" }
      }
    }
  });

  if (!program) return jsonError("Program not found", 404);
  return jsonOk(program);
}

export async function PUT(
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

  const existing = await prisma.program.findUnique({ where: { id } });
  if (!existing) return jsonError("Program not found", 404);

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return jsonError("Invalid JSON payload");

  const data: Record<string, unknown> = {};
  if (typeof body.slug === "string" && body.slug.trim()) {
    const slug = body.slug.trim();
    if (slug !== existing.slug) {
      const duplicate = await prisma.program.findUnique({ where: { slug } });
      if (duplicate) return jsonError("slug already exists", 409);
    }
    data.slug = slug;
  }
  if (typeof body.university === "string" && body.university.trim()) data.university = body.university.trim();
  if (body.faculty !== undefined) data.faculty = toOptionalString(body.faculty);
  if (typeof body.programName === "string" && body.programName.trim()) data.programName = body.programName.trim();
  if (typeof body.round === "string" && body.round.trim()) data.round = body.round.trim();
  if (body.year !== undefined) {
    const year = Number(body.year);
    if (!Number.isInteger(year)) return jsonError("year must be an integer");
    data.year = year;
  }
  if (body.field !== undefined) data.field = toOptionalString(body.field);
  if (body.description !== undefined) data.description = toOptionalString(body.description);
  if (body.deadlineText !== undefined) data.deadlineText = toOptionalString(body.deadlineText);
  if (body.status !== undefined) data.status = parseProgramStatus(body.status, existing.status);
  if (body.verified !== undefined) data.verified = Boolean(body.verified);
  if (body.lastCheckedAt !== undefined) data.lastCheckedAt = parseDateOrNull(body.lastCheckedAt);

  if (Object.keys(data).length === 0) {
    return jsonError("No valid fields to update");
  }

  const program = await prisma.program.update({
    where: { id },
    data
  });

  await createUpdateLog({
    entityType: "program",
    entityId: String(id),
    action: "UPDATE",
    changedFields: data,
    actor: admin.actor
  });

  return jsonOk(program);
}
