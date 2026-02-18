import { jsonError, jsonOk } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as
    | {
        programId?: number;
        message?: string;
        reporterEmail?: string;
        suggestedUrl?: string;
      }
    | null;

  if (!body?.message || body.message.trim().length < 5) {
    return jsonError("message is required and must be at least 5 characters");
  }

  const report = await prisma.issueReport.create({
    data: {
      programId: body.programId ?? null,
      message: body.message.trim(),
      reporterEmail: body.reporterEmail?.trim() || null,
      suggestedUrl: body.suggestedUrl?.trim() || null
    }
  });

  return jsonOk({ id: report.id, status: report.status }, { status: 201 });
}
