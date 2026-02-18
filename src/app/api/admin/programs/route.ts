import { ProgramStatus } from "@prisma/client";
import { requireAdmin } from "@/lib/admin-auth";
import { parseProgramInput } from "@/lib/admin-validators";
import { jsonError, jsonOk } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { createUpdateLog } from "@/lib/update-log";

export async function GET(request: Request) {
  const admin = await requireAdmin(request);
  if (admin instanceof Response) return admin;

  const programs = await prisma.program.findMany({
    orderBy: [{ updatedAt: "desc" }],
    take: 200
  });

  return jsonOk({ items: programs });
}

export async function POST(request: Request) {
  const admin = await requireAdmin(request);
  if (admin instanceof Response) return admin;

  const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
  if (!body) return jsonError("Invalid JSON payload");

  const parsed = parseProgramInput(body);
  if (!parsed) {
    return jsonError("Invalid program payload. Required: slug, university, programName, round, year");
  }

  const existingSlug = await prisma.program.findUnique({ where: { slug: parsed.slug } });
  if (existingSlug) {
    return jsonError("slug already exists", 409);
  }

  const program = await prisma.program.create({
    data: {
      ...parsed,
      status: ProgramStatus.DRAFT
    }
  });

  await createUpdateLog({
    entityType: "program",
    entityId: String(program.id),
    action: "CREATE",
    changedFields: parsed,
    actor: admin.actor
  });

  return jsonOk(program, { status: 201 });
}
