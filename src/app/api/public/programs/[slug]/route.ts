import { ProgramStatus } from "@prisma/client";
import { jsonError, jsonOk } from "@/lib/http";
import { prisma } from "@/lib/prisma";
import { serializePublicProgram } from "@/lib/serializers";

export async function GET(
  _request: Request,
  context: {
    params: Promise<{ slug: string }>;
  }
) {
  const { slug } = await context.params;
  const program = await prisma.program.findFirst({
    where: {
      slug,
      status: ProgramStatus.PUBLISHED
    },
    include: {
      requirements: {
        orderBy: [{ group: "asc" }, { id: "asc" }]
      },
      sources: {
        orderBy: [{ publishedAt: "desc" }, { id: "desc" }]
      }
    }
  });

  if (!program) {
    return jsonError("Program not found", 404);
  }

  return jsonOk(serializePublicProgram(program));
}
