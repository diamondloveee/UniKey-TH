import { ProgramStatus, RequirementGroup } from "@prisma/client";
import { evaluateMatch } from "@/lib/match-engine";
import { jsonError, jsonOk } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as
    | {
        slug?: string;
        programId?: number;
        scores?: Record<string, number | string>;
      }
    | null;

  if (!body?.slug && !body?.programId) {
    return jsonError("slug or programId is required");
  }

  if (!body?.scores || typeof body.scores !== "object") {
    return jsonError("scores must be an object");
  }

  const program = await prisma.program.findFirst({
    where: {
      ...(body.slug ? { slug: body.slug } : { id: body.programId }),
      status: ProgramStatus.PUBLISHED
    },
    include: {
      requirements: {
        where: { group: { in: [RequirementGroup.MINIMUM, RequirementGroup.SCORING] } }
      }
    }
  });

  if (!program) {
    return jsonError("Program not found", 404);
  }

  const normalizedScores: Record<string, number | undefined> = {};
  for (const [kind, rawValue] of Object.entries(body.scores)) {
    const value = Number(rawValue);
    if (Number.isFinite(value)) {
      normalizedScores[kind.toUpperCase()] = value;
    }
  }

  const result = evaluateMatch(
    program.requirements.map((req) => ({
      id: req.id,
      kind: req.kind.toUpperCase(),
      operator: req.operator,
      minValue: req.minValue,
      maxValue: req.maxValue,
      isRequired: req.isRequired
    })),
    normalizedScores
  );

  return jsonOk({
    program: {
      id: program.id,
      slug: program.slug,
      name: program.programName
    },
    result
  });
}
