import { ProgramStatus, RequirementGroup, RequirementOperator } from "@prisma/client";
import { isValidScoreKind } from "@/lib/score-registry";

export type ProgramInput = {
  slug: string;
  university: string;
  faculty: string | null;
  programName: string;
  round: string;
  year: number;
  field: string | null;
  description: string | null;
  deadlineText: string | null;
  status: ProgramStatus;
  verified: boolean;
  lastCheckedAt: Date | null;
};

export function toOptionalString(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  return trimmed ? trimmed : null;
}

export function parseProgramStatus(value: unknown, fallback: ProgramStatus = ProgramStatus.DRAFT) {
  if (typeof value !== "string") return fallback;
  const normalized = value.toUpperCase();
  if (normalized === ProgramStatus.PUBLISHED) return ProgramStatus.PUBLISHED;
  if (normalized === ProgramStatus.DRAFT) return ProgramStatus.DRAFT;
  return fallback;
}

export function parseDateOrNull(value: unknown): Date | null {
  if (!value || typeof value !== "string") return null;
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function parseProgramInput(payload: Record<string, unknown>): ProgramInput | null {
  const slug = typeof payload.slug === "string" ? payload.slug.trim() : "";
  const university = typeof payload.university === "string" ? payload.university.trim() : "";
  const programName = typeof payload.programName === "string" ? payload.programName.trim() : "";
  const round = typeof payload.round === "string" ? payload.round.trim() : "";
  const year = Number(payload.year);

  if (!slug || !university || !programName || !round || !Number.isInteger(year)) {
    return null;
  }

  return {
    slug,
    university,
    faculty: toOptionalString(payload.faculty),
    programName,
    round,
    year,
    field: toOptionalString(payload.field),
    description: toOptionalString(payload.description),
    deadlineText: toOptionalString(payload.deadlineText),
    status: parseProgramStatus(payload.status),
    verified: Boolean(payload.verified),
    lastCheckedAt: parseDateOrNull(payload.lastCheckedAt)
  };
}

export function parseRequirementGroup(value: unknown): RequirementGroup {
  if (typeof value !== "string") return RequirementGroup.MINIMUM;
  const normalized = value.toUpperCase();
  if (normalized in RequirementGroup) {
    return RequirementGroup[normalized as keyof typeof RequirementGroup];
  }
  return RequirementGroup.MINIMUM;
}

export function parseRequirementOperator(value: unknown): RequirementOperator {
  if (typeof value !== "string") return RequirementOperator.GTE;
  const normalized = value.toUpperCase();
  if (normalized in RequirementOperator) {
    return RequirementOperator[normalized as keyof typeof RequirementOperator];
  }
  return RequirementOperator.GTE;
}

export function validateRequirement(payload: Record<string, unknown>) {
  const kind = typeof payload.kind === "string" ? payload.kind.trim().toUpperCase() : "";
  if (!kind) {
    return { ok: false as const, error: "kind is required" };
  }
  if (!isValidScoreKind(kind)) {
    return { ok: false as const, error: `Unknown score kind: ${kind}` };
  }
  return { ok: true as const, kind };
}
