import { RequirementGroup } from "@prisma/client";
import {
  parseRequirementGroup,
  parseRequirementOperator,
  toOptionalString,
  validateRequirement
} from "@/lib/admin-validators";
import { requireAdmin } from "@/lib/admin-auth";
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
    group: RequirementGroup;
    kind: string;
    operator: ReturnType<typeof parseRequirementOperator>;
    minValue: number | null;
    maxValue: number | null;
    weight: number | null;
    isRequired: boolean;
    note: string | null;
    rawText: string | null;
    programId: number;
  }> = [];

  for (let i = 0; i < body.items.length; i += 1) {
    const item = body.items[i];
    const group = parseRequirementGroup(item.group);
    const kind = typeof item.kind === "string" ? item.kind.trim().toUpperCase() : "";
    if (!kind) return jsonError(`items[${i}].kind is required`);

    if (group === RequirementGroup.MINIMUM || group === RequirementGroup.SCORING) {
      const check = validateRequirement({ kind });
      if (!check.ok) return jsonError(`items[${i}].${check.error}`);
    }

    const minValue = item.minValue === undefined || item.minValue === null ? null : Number(item.minValue);
    const maxValue = item.maxValue === undefined || item.maxValue === null ? null : Number(item.maxValue);
    const weight = item.weight === undefined || item.weight === null ? null : Number(item.weight);
    if (minValue !== null && !Number.isFinite(minValue)) return jsonError(`items[${i}].minValue invalid`);
    if (maxValue !== null && !Number.isFinite(maxValue)) return jsonError(`items[${i}].maxValue invalid`);
    if (weight !== null && !Number.isFinite(weight)) return jsonError(`items[${i}].weight invalid`);

    rows.push({
      programId,
      group,
      kind,
      operator: parseRequirementOperator(item.operator),
      minValue,
      maxValue,
      weight,
      isRequired: item.isRequired === undefined ? true : Boolean(item.isRequired),
      note: toOptionalString(item.note),
      rawText: toOptionalString(item.rawText)
    });
  }

  await prisma.$transaction([
    prisma.requirement.deleteMany({ where: { programId } }),
    ...(rows.length > 0 ? [prisma.requirement.createMany({ data: rows })] : [])
  ]);

  await createUpdateLog({
    entityType: "program",
    entityId: String(programId),
    action: "REQUIREMENTS_REPLACED",
    changedFields: { count: rows.length },
    actor: admin.actor
  });

  const requirements = await prisma.requirement.findMany({
    where: { programId },
    orderBy: { id: "asc" }
  });
  return jsonOk({ items: requirements });
}
