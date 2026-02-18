import { ProgramStatus } from "@prisma/client";
import { jsonOk } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { serializePublicProgram } from "@/lib/serializers";

const DEFAULT_PAGE_SIZE = 20;
const MAX_PAGE_SIZE = 50;

export async function GET(request: Request) {
  const url = new URL(request.url);
  const q = (url.searchParams.get("q") ?? "").trim();
  const university = (url.searchParams.get("university") ?? "").trim();
  const round = (url.searchParams.get("round") ?? "").trim();
  const yearRaw = (url.searchParams.get("year") ?? "").trim();
  const pageRaw = Number(url.searchParams.get("page") ?? "1");
  const pageSizeRaw = Number(url.searchParams.get("pageSize") ?? String(DEFAULT_PAGE_SIZE));

  const page = Number.isFinite(pageRaw) && pageRaw > 0 ? Math.floor(pageRaw) : 1;
  const pageSize = Number.isFinite(pageSizeRaw)
    ? Math.max(1, Math.min(MAX_PAGE_SIZE, Math.floor(pageSizeRaw)))
    : DEFAULT_PAGE_SIZE;
  const year = yearRaw ? Number(yearRaw) : null;

  const where = {
    status: ProgramStatus.PUBLISHED,
    ...(university ? { university: { contains: university } } : {}),
    ...(round ? { round: { contains: round } } : {}),
    ...(year && Number.isInteger(year) ? { year } : {}),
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
  };

  const [total, programs] = await Promise.all([
    prisma.program.count({ where }),
    prisma.program.findMany({
      where,
      orderBy: [{ year: "desc" }, { university: "asc" }, { programName: "asc" }],
      skip: (page - 1) * pageSize,
      take: pageSize,
      include: {
        requirements: {
          where: { isRequired: true },
          orderBy: { id: "asc" }
        },
        sources: {
          orderBy: { id: "desc" },
          take: 3
        }
      }
    })
  ]);

  return jsonOk({
    pagination: {
      page,
      pageSize,
      total,
      totalPages: Math.ceil(total / pageSize)
    },
    items: programs.map((program) => serializePublicProgram(program))
  });
}
