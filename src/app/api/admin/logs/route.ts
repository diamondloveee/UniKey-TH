import { requireAdmin } from "@/lib/admin-auth";
import { jsonOk } from "@/lib/http";
import { prisma } from "@/lib/prisma";

export async function GET(request: Request) {
  const admin = await requireAdmin(request);
  if (admin instanceof Response) return admin;

  const url = new URL(request.url);
  const entityType = url.searchParams.get("entityType") ?? undefined;
  const entityId = url.searchParams.get("entityId") ?? undefined;
  const takeRaw = Number(url.searchParams.get("take") ?? "100");
  const take = Number.isFinite(takeRaw) ? Math.max(1, Math.min(500, Math.floor(takeRaw))) : 100;

  const logs = await prisma.updateLog.findMany({
    where: {
      ...(entityType ? { entityType } : {}),
      ...(entityId ? { entityId } : {})
    },
    orderBy: {
      createdAt: "desc"
    },
    take
  });

  return jsonOk({ items: logs });
}
