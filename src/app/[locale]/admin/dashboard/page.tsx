import { getTranslations } from "next-intl/server";
import { PageHeader } from "@/components/page-header";
import { SectionHeader } from "@/components/section-header";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Link } from "@/i18n/navigation";
import { getAdminMetrics } from "@/lib/metrics";
import { prisma } from "@/lib/prisma";

function mapIntlLocale(locale: string) {
  return locale === "th" ? "th-TH" : "en-US";
}

export default async function AdminDashboardPage({
  params
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const intlLocale = mapIntlLocale(locale);
  const t = await getTranslations("admin");

  const [metrics, recentLogs] = await Promise.all([
    getAdminMetrics(),
    prisma.updateLog.findMany({
      orderBy: { createdAt: "desc" },
      take: 10
    })
  ]);

  return (
    <section className="space-y-6">
      <PageHeader
        title={t("dashboardTitle")}
        description={t("dashboardDescription")}
        actions={
          <Button asChild variant="outline">
            <Link href="/admin/console">{t("openConsole")}</Link>
          </Button>
        }
      />

      <SectionHeader title={t("topKpis")} />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <KpiCard title={t("publishedPrograms")} value={metrics.programs.publishedTotal} subtitle={t("publiclyVisibleNow")} />
        <KpiCard title={t("verifiedRatio")} value={`${metrics.programs.verifiedRatio}%`} subtitle={t("verifiedCount", { count: metrics.programs.verifiedCount })} />
        <KpiCard title={t("outdatedEntries")} value={metrics.programs.outdatedCount} subtitle={t("thresholdDays", { count: metrics.programs.outdatedThresholdDays })} />
        <KpiCard title={t("openIssues")} value={metrics.issues.openCount} subtitle={t("overSlaCount", { count: metrics.issues.openOverSlaCount })} />
      </div>

      <Card>
        <CardHeader>
          <SectionHeader title={t("trustCoverage")} />
          <CardDescription>{t("trustCoverageDesc")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium">{t("verifiedRatioLabel")}</p>
              <p className="text-sm text-muted-foreground">{metrics.programs.verifiedRatio}%</p>
            </div>
            <Progress value={metrics.programs.verifiedRatio} />
          </div>
          <div className="grid gap-4 md:grid-cols-3">
            <StatMini label={t("issuesTotal")} value={metrics.issues.total} />
            <StatMini label={t("closedWithinSla")} value={`${metrics.issues.resolvedWithinSlaRatio}%`} />
            <StatMini label={t("avgResolution")} value={`${metrics.issues.avgResolutionHours}h`} />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <SectionHeader title={t("recentLogs")} />
          <CardDescription>{t("recentLogsDesc")}</CardDescription>
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("tableTime")}</TableHead>
                <TableHead>{t("tableAction")}</TableHead>
                <TableHead>{t("tableEntity")}</TableHead>
                <TableHead>{t("tableActor")}</TableHead>
                <TableHead>{t("tableNote")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {recentLogs.map((log) => (
                <TableRow key={log.id}>
                  <TableCell className="text-xs text-muted-foreground">{log.createdAt.toLocaleString(intlLocale)}</TableCell>
                  <TableCell>
                    <Badge variant="secondary">{log.action}</Badge>
                  </TableCell>
                  <TableCell className="text-sm">
                    {log.entityType}:{log.entityId}
                  </TableCell>
                  <TableCell className="text-sm">{log.actor}</TableCell>
                  <TableCell className="max-w-[280px] truncate text-sm text-muted-foreground">{log.note ?? "-"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </section>
  );
}

function KpiCard({
  title,
  value,
  subtitle
}: {
  title: string;
  value: number | string;
  subtitle: string;
}) {
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardDescription>{title}</CardDescription>
        <CardTitle className="text-4xl font-semibold">{value}</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-sm text-muted-foreground">{subtitle}</p>
      </CardContent>
    </Card>
  );
}

function StatMini({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="rounded-lg border bg-muted/40 p-4">
      <p className="text-xs uppercase tracking-wide text-muted-foreground">{label}</p>
      <p className="mt-1 text-xl font-semibold">{value}</p>
    </div>
  );
}
