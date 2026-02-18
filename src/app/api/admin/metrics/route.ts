import { requireAdmin } from "@/lib/admin-auth";
import { jsonOk } from "@/lib/http";
import { getAdminMetrics } from "@/lib/metrics";

export async function GET(request: Request) {
  const admin = await requireAdmin(request);
  if (admin instanceof Response) return admin;

  const metrics = await getAdminMetrics();
  return jsonOk(metrics);
}
