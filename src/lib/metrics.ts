import { IssueStatus, ProgramStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { getOutdatedThresholdDays, isOutdated } from "@/lib/trust";

const DEFAULT_ISSUE_SLA_DAYS = 7;

export function getIssueSlaDays() {
  const raw = process.env.ISSUE_SLA_DAYS;
  const parsed = raw ? Number(raw) : Number.NaN;
  if (!Number.isFinite(parsed) || parsed <= 0) return DEFAULT_ISSUE_SLA_DAYS;
  return parsed;
}

function round(value: number, digits = 2) {
  const p = 10 ** digits;
  return Math.round(value * p) / p;
}

export async function getAdminMetrics() {
  const [publishedPrograms, issues] = await Promise.all([
    prisma.program.findMany({
      where: { status: ProgramStatus.PUBLISHED },
      select: {
        id: true,
        verified: true,
        lastCheckedAt: true
      }
    }),
    prisma.issueReport.findMany({
      select: {
        id: true,
        status: true,
        createdAt: true,
        updatedAt: true
      }
    })
  ]);

  const publishedTotal = publishedPrograms.length;
  const verifiedCount = publishedPrograms.filter((p) => p.verified).length;
  const outdatedCount = publishedPrograms.filter((p) => isOutdated(p.lastCheckedAt)).length;
  const verifiedRatio = publishedTotal === 0 ? 0 : (verifiedCount / publishedTotal) * 100;

  const issueSlaDays = getIssueSlaDays();
  const slaMs = issueSlaDays * 24 * 60 * 60 * 1000;
  const now = Date.now();

  const openIssues = issues.filter((i) => i.status === IssueStatus.OPEN || i.status === IssueStatus.REVIEWING);
  const openOverSlaCount = openIssues.filter((i) => now - i.createdAt.getTime() > slaMs).length;

  const closedIssues = issues.filter((i) => i.status === IssueStatus.RESOLVED || i.status === IssueStatus.REJECTED);
  const closedWithinSla = closedIssues.filter((i) => i.updatedAt.getTime() - i.createdAt.getTime() <= slaMs).length;
  const avgResolutionHours =
    closedIssues.length === 0
      ? 0
      : closedIssues.reduce((sum, i) => sum + (i.updatedAt.getTime() - i.createdAt.getTime()) / 3600000, 0) /
        closedIssues.length;

  return {
    programs: {
      publishedTotal,
      verifiedCount,
      verifiedRatio: round(verifiedRatio, 1),
      outdatedCount,
      outdatedThresholdDays: getOutdatedThresholdDays()
    },
    issues: {
      total: issues.length,
      openCount: openIssues.length,
      openOverSlaCount,
      closedCount: closedIssues.length,
      resolvedWithinSlaCount: closedWithinSla,
      resolvedWithinSlaRatio: closedIssues.length === 0 ? 0 : round((closedWithinSla / closedIssues.length) * 100, 1),
      avgResolutionHours: round(avgResolutionHours, 1),
      slaDays: issueSlaDays
    }
  };
}
