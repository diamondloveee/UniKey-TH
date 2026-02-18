import { ProgramStatus, RequirementGroup, RequirementOperator } from "@prisma/client";
import { evaluateMatch } from "@/lib/match-engine";
import { jsonError, jsonOk } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { buildTrustMeta } from "@/lib/trust";

const DEFAULT_NEAR_THRESHOLD_PERCENT = 10;

function getNearThresholdPercent() {
  const raw = process.env.MATCH_NEAR_THRESHOLD_PERCENT;
  const parsed = raw ? Number(raw) : Number.NaN;
  if (!Number.isFinite(parsed) || parsed <= 0) return DEFAULT_NEAR_THRESHOLD_PERCENT;
  return parsed;
}

function isNearByDeficit(
  requirements: Array<{
    kind: string;
    operator: RequirementOperator;
    minValue: number | null;
    maxValue: number | null;
    isRequired: boolean;
  }>,
  scores: Record<string, number | undefined>,
  thresholdPercent: number
) {
  for (const req of requirements) {
    if (!req.isRequired) continue;
    const actual = scores[req.kind];
    if (actual === undefined || Number.isNaN(actual)) continue;

    if (req.operator === "GTE" && req.minValue !== null && actual < req.minValue) {
      const deficitPercent = ((req.minValue - actual) / req.minValue) * 100;
      if (deficitPercent > thresholdPercent) return false;
    }
    if (req.operator === "LTE" && req.maxValue !== null && actual > req.maxValue) {
      const deficitPercent = ((actual - req.maxValue) / req.maxValue) * 100;
      if (deficitPercent > thresholdPercent) return false;
    }
    if (req.operator === "EQ") {
      const target = req.minValue ?? req.maxValue;
      if (target === null || target === 0) continue;
      const deltaPercent = (Math.abs(actual - target) / target) * 100;
      if (deltaPercent > thresholdPercent) return false;
    }
  }
  return true;
}

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as
    | {
        scores?: Record<string, number | string>;
        q?: string;
        round?: string;
        year?: number;
        limit?: number;
      }
    | null;

  if (!body?.scores || typeof body.scores !== "object") {
    return jsonError("scores must be an object");
  }

  const q = body.q?.trim();
  const round = body.round?.trim();
  const year = Number.isInteger(body.year) ? body.year : undefined;
  const limit = Number.isFinite(body.limit) ? Math.max(1, Math.min(300, Math.floor(body.limit!))) : 120;

  const programs = await prisma.program.findMany({
    where: {
      status: ProgramStatus.PUBLISHED,
      ...(round ? { round: { contains: round } } : {}),
      ...(year ? { year } : {}),
      ...(q
        ? {
            OR: [
              { university: { contains: q } },
              { faculty: { contains: q } },
              { programName: { contains: q } },
              { field: { contains: q } }
            ]
          }
        : {})
    },
    include: {
      requirements: {
        where: {
          group: {
            in: [RequirementGroup.MINIMUM, RequirementGroup.SCORING]
          }
        }
      }
    },
    orderBy: [{ year: "desc" }, { programName: "asc" }],
    take: limit
  });

  const normalizedScores: Record<string, number | undefined> = {};
  for (const [kind, rawValue] of Object.entries(body.scores)) {
    const value = Number(rawValue);
    if (Number.isFinite(value)) {
      normalizedScores[kind.toUpperCase()] = value;
    }
  }

  const nearThresholdPercent = getNearThresholdPercent();
  const pass: unknown[] = [];
  const near: unknown[] = [];
  const notPass: unknown[] = [];

  for (const program of programs) {
    const requirements = program.requirements.map((req) => ({
      id: req.id,
      kind: req.kind.toUpperCase(),
      operator: req.operator,
      minValue: req.minValue,
      maxValue: req.maxValue,
      isRequired: req.isRequired
    }));

    const result = evaluateMatch(requirements, normalizedScores);
    const item = {
      id: program.id,
      slug: program.slug,
      programName: program.programName,
      university: program.university,
      faculty: program.faculty,
      round: program.round,
      year: program.year,
      trust: buildTrustMeta({
        verified: program.verified,
        verifiedAt: program.verifiedAt,
        verifiedBy: program.verifiedBy,
        lastCheckedAt: program.lastCheckedAt
      }),
      result
    };

    if (result.pass) {
      pass.push(item);
      continue;
    }

    const eligibleNear =
      result.missing.length <= 1 &&
      result.belowMin.length <= 2 &&
      isNearByDeficit(requirements, normalizedScores, nearThresholdPercent);

    if (eligibleNear) {
      near.push(item);
    } else {
      notPass.push(item);
    }
  }

  return jsonOk({
    summary: {
      total: programs.length,
      pass: pass.length,
      near: near.length,
      notPass: notPass.length,
      nearThresholdPercent
    },
    categories: {
      pass,
      near,
      notPass
    }
  });
}
