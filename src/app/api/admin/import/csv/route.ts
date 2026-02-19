import { requireAdmin } from "@/lib/admin-auth";
import { importProgramsFromCsv } from "@/lib/csv-import";
import { jsonError, jsonOk } from "@/lib/http";

export async function POST(request: Request) {
  const admin = await requireAdmin(request);
  if (admin instanceof Response) return admin;

  const body = (await request.json().catch(() => null)) as { csv?: string } | null;
  const csv = body?.csv;
  if (!csv || typeof csv !== "string" || !csv.trim()) {
    return jsonError("csv string is required");
  }

  const result = await importProgramsFromCsv(csv, admin.actor);
  return jsonOk(result);
}
