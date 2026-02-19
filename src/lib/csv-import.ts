import { ProgramStatus, RequirementGroup, RequirementOperator } from "@prisma/client";
import { parseCsv } from "@/lib/csv";
import { prisma } from "@/lib/prisma";
import { isValidScoreKind } from "@/lib/score-registry";
import { createUpdateLog } from "@/lib/update-log";

type CsvImportResult = {
  created: number;
  updated: number;
  errors: Array<{ row: number; message: string }>;
};

type GroupedProgram = {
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
  requirements: Array<{
    group: RequirementGroup;
    kind: string;
    operator: RequirementOperator;
    minValue: number | null;
    maxValue: number | null;
    weight: number | null;
    isRequired: boolean;
    note: string | null;
    rawText: string | null;
  }>;
  sources: Array<{
    title: string;
    url: string;
    publishedAt: Date | null;
    fetchedAt: Date | null;
  }>;
};

function parseDate(value: string | undefined) {
  if (!value) return null;
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return null;
  return date;
}

function parseNumber(value: string | undefined) {
  if (!value) return null;
  const num = Number(value);
  return Number.isFinite(num) ? num : null;
}

function parseBoolean(value: string | undefined, fallback = false) {
  if (!value) return fallback;
  const normalized = value.toLowerCase();
  if (["1", "true", "yes", "y"].includes(normalized)) return true;
  if (["0", "false", "no", "n"].includes(normalized)) return false;
  return fallback;
}

function parseProgramStatus(value: string | undefined) {
  if (!value) return ProgramStatus.DRAFT;
  const normalized = value.toUpperCase();
  if (normalized === "PUBLISHED") return ProgramStatus.PUBLISHED;
  return ProgramStatus.DRAFT;
}

function parseRequirementGroup(value: string | undefined) {
  if (!value) return RequirementGroup.MINIMUM;
  const normalized = value.toUpperCase();
  if (normalized in RequirementGroup) {
    return RequirementGroup[normalized as keyof typeof RequirementGroup];
  }
  return RequirementGroup.MINIMUM;
}

function parseRequirementOperator(value: string | undefined) {
  if (!value) return RequirementOperator.GTE;
  const normalized = value.toUpperCase();
  if (normalized in RequirementOperator) {
    return RequirementOperator[normalized as keyof typeof RequirementOperator];
  }
  return RequirementOperator.GTE;
}

export async function importProgramsFromCsv(csvText: string, actor: string): Promise<CsvImportResult> {
  const rows = parseCsv(csvText);
  if (rows.length <= 1) {
    return {
      created: 0,
      updated: 0,
      errors: [{ row: 0, message: "CSV has no data rows" }]
    };
  }

  const headers = rows[0].map((h) => h.trim());
  const headerMap = new Map<string, number>();
  headers.forEach((name, idx) => {
    headerMap.set(name, idx);
  });

  const requiredColumns = ["slug", "university", "programName", "round", "year"];
  const missingColumns = requiredColumns.filter((column) => !headerMap.has(column));
  if (missingColumns.length > 0) {
    return {
      created: 0,
      updated: 0,
      errors: [{ row: 0, message: `Missing required columns: ${missingColumns.join(", ")}` }]
    };
  }

  const grouped = new Map<string, GroupedProgram>();
  const errors: Array<{ row: number; message: string }> = [];

  for (let i = 1; i < rows.length; i += 1) {
    const row = rows[i];
    const rowNumber = i + 1;
    const get = (name: string) => {
      const idx = headerMap.get(name);
      if (idx === undefined) return "";
      return (row[idx] ?? "").trim();
    };

    const slug = get("slug");
    const university = get("university");
    const programName = get("programName");
    const round = get("round");
    const year = Number(get("year"));

    if (!slug || !university || !programName || !round || !Number.isInteger(year)) {
      errors.push({
        row: rowNumber,
        message: "Required fields invalid (slug, university, programName, round, year)"
      });
      continue;
    }

    const requirementKind = get("requirementKind");
    if (requirementKind && !isValidScoreKind(requirementKind)) {
      errors.push({
        row: rowNumber,
        message: `Unknown score kind: ${requirementKind}`
      });
      continue;
    }

    if (!grouped.has(slug)) {
      grouped.set(slug, {
        slug,
        university,
        faculty: get("faculty") || null,
        programName,
        round,
        year,
        field: get("field") || null,
        description: get("description") || null,
        deadlineText: get("deadlineText") || null,
        status: parseProgramStatus(get("status")),
        verified: parseBoolean(get("verified")),
        lastCheckedAt: parseDate(get("lastCheckedAt")),
        requirements: [],
        sources: []
      });
    }

    const program = grouped.get(slug)!;

    if (requirementKind) {
      program.requirements.push({
        group: parseRequirementGroup(get("requirementGroup")),
        kind: requirementKind.toUpperCase(),
        operator: parseRequirementOperator(get("requirementOperator")),
        minValue: parseNumber(get("min")),
        maxValue: parseNumber(get("max")),
        weight: parseNumber(get("weight")),
        isRequired: parseBoolean(get("isRequired"), true),
        note: get("requirementNote") || null,
        rawText: get("requirementRawText") || null
      });
    }

    const sourceTitle = get("sourceTitle");
    const sourceUrl = get("sourceUrl");
    if (sourceTitle && sourceUrl) {
      program.sources.push({
        title: sourceTitle,
        url: sourceUrl,
        publishedAt: parseDate(get("sourcePublishedAt")),
        fetchedAt: parseDate(get("sourceFetchedAt")) ?? new Date()
      });
    }
  }

  let created = 0;
  let updated = 0;

  for (const program of grouped.values()) {
    const existing = await prisma.program.findUnique({
      where: { slug: program.slug },
      select: { id: true }
    });

    const saved = existing
      ? await prisma.program.update({
          where: { id: existing.id },
          data: {
            university: program.university,
            faculty: program.faculty,
            programName: program.programName,
            round: program.round,
            year: program.year,
            field: program.field,
            description: program.description,
            deadlineText: program.deadlineText,
            status: program.status,
            verified: program.verified,
            lastCheckedAt: program.lastCheckedAt
          }
        })
      : await prisma.program.create({
          data: {
            slug: program.slug,
            university: program.university,
            faculty: program.faculty,
            programName: program.programName,
            round: program.round,
            year: program.year,
            field: program.field,
            description: program.description,
            deadlineText: program.deadlineText,
            status: program.status,
            verified: program.verified,
            lastCheckedAt: program.lastCheckedAt
          }
        });

    if (existing) {
      updated += 1;
    } else {
      created += 1;
    }

    await prisma.requirement.deleteMany({ where: { programId: saved.id } });
    await prisma.source.deleteMany({ where: { programId: saved.id } });

    if (program.requirements.length > 0) {
      await prisma.requirement.createMany({
        data: program.requirements.map((req) => ({
          ...req,
          programId: saved.id
        }))
      });
    }

    if (program.sources.length > 0) {
      await prisma.source.createMany({
        data: program.sources.map((source) => ({
          ...source,
          programId: saved.id
        }))
      });
    }

    await createUpdateLog({
      entityType: "program",
      entityId: String(saved.id),
      action: "IMPORT_UPSERT",
      changedFields: {
        slug: saved.slug,
        requirements: program.requirements.length,
        sources: program.sources.length
      },
      actor
    });
  }

  return { created, updated, errors };
}
