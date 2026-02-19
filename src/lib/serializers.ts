import type { Program, Requirement, Source } from "@prisma/client";
import { buildTrustMeta } from "@/lib/trust";

type ProgramWithRelations = Program & {
  requirements?: Requirement[];
  sources?: Source[];
};

export function serializePublicProgram(program: ProgramWithRelations) {
  return {
    id: program.id,
    slug: program.slug,
    university: program.university,
    faculty: program.faculty,
    programName: program.programName,
    round: program.round,
    year: program.year,
    field: program.field,
    description: program.description,
    deadlineText: program.deadlineText,
    trust: buildTrustMeta({
      verified: program.verified,
      verifiedAt: program.verifiedAt,
      verifiedBy: program.verifiedBy,
      lastCheckedAt: program.lastCheckedAt
    }),
    requirements: program.requirements ?? [],
    sources: program.sources ?? []
  };
}

export function parseProgramId(raw: string) {
  const id = Number(raw);
  if (!Number.isInteger(id) || id <= 0) return null;
  return id;
}
