import { requireAdmin } from "@/lib/admin-auth";
import { parseDateOrNull, toOptionalString } from "@/lib/admin-validators";
import { jsonError, jsonOk } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { parseProgramId } from "@/lib/serializers";
import { createUpdateLog } from "@/lib/update-log";

export async function PUT(
  request: Request,
  context: {
    params: Promise<{ id: string }>;
  }
) {
  const admin = await requireAdmin(request);
  if (admin instanceof Response) return admin;

  const { id: rawId } = await context.params;
  const programId = parseProgramId(rawId);
  if (!programId) return jsonError("Invalid program id");

  const body = (await request.json().catch(() => null)) as { items?: Record<string, unknown>[] } | null;
  if (!body || !Array.isArray(body.items)) {
    return jsonError("items array is required");
  }

  const rows: Array<{
    programId: number;
    title: string;
    url: string;
    publishedAt: Date | null;
    fetchedAt: Date | null;
  }> = [];

  for (let i = 0; i < body.items.length; i += 1) {
    const item = body.items[i];
    const title = toOptionalString(item.title);
    const url = toOptionalString(item.url);
    if (!title || !url) {
      return jsonError(`items[${i}] must include title and url`);
    }
    rows.push({
      programId,
      title,
      url,
      publishedAt: parseDateOrNull(item.publishedAt),
      fetchedAt: parseDateOrNull(item.fetchedAt) ?? new Date()
    });
  }

  await prisma.$transaction([
    prisma.source.deleteMany({ where: { programId } }),
    ...(rows.length > 0 ? [prisma.source.createMany({ data: rows })] : [])
  ]);

  await createUpdateLog({
    entityType: "program",
    entityId: String(programId),
    action: "SOURCES_REPLACED",
    changedFields: { count: rows.length },
    actor: admin.actor
  });

  const sources = await prisma.source.findMany({
    where: { programId },
    orderBy: [{ publishedAt: "desc" }, { id: "desc" }]
  });
  return jsonOk({ items: sources });
}
