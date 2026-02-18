import { ProgramStatus } from "@prisma/client";
import { getTranslations } from "next-intl/server";
import { notFound } from "next/navigation";
import { PageHeader } from "@/components/page-header";
import { ReportIssueForm } from "@/components/report-issue-form";
import { SectionHeader } from "@/components/section-header";
import { TrustBadge } from "@/components/trust-badge";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { prisma } from "@/lib/prisma";
import { serializePublicProgram } from "@/lib/serializers";

function mapIntlLocale(locale: string) {
  return locale === "th" ? "th-TH" : "en-US";
}

export default async function ProgramDetailPage({
  params
}: {
  params: Promise<{ locale: string; slug: string }>;
}) {
  const { locale, slug } = await params;
  const t = await getTranslations("program");
  const intlLocale = mapIntlLocale(locale);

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
  if (!program) notFound();

  const data = serializePublicProgram(program);

  return (
    <section className="space-y-4">
      <PageHeader
        title={data.programName}
        description={t("summaryDescription", {
          university: data.university,
          faculty: data.faculty ? ` · ${data.faculty}` : "",
          round: data.round,
          year: data.year
        })}
      />

      <Card>
        <CardHeader className="space-y-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <Badge variant="secondary">{t("public")}</Badge>
          </div>
          <TrustBadge verified={data.trust.verified} outdated={data.trust.outdated} lastCheckedAt={data.trust.lastCheckedAt} />
          {data.trust.outdated ? <Badge variant="warning">{t("outdatedWarning")}</Badge> : null}
        </CardHeader>
        <CardContent className="space-y-2">
          {data.description ? <p>{data.description}</p> : null}
          {data.deadlineText ? (
            <p>
              <span className="font-semibold">{t("deadline")}:</span> {data.deadlineText}
            </p>
          ) : null}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <SectionHeader title={t("requirements")} />
        </CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>{t("group")}</TableHead>
                <TableHead>{t("kind")}</TableHead>
                <TableHead>{t("operator")}</TableHead>
                <TableHead>{t("min")}</TableHead>
                <TableHead>{t("max")}</TableHead>
                <TableHead>{t("required")}</TableHead>
                <TableHead>{t("note")}</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.requirements.map((req) => (
                <TableRow key={req.id}>
                  <TableCell>{req.group}</TableCell>
                  <TableCell>{req.kind}</TableCell>
                  <TableCell>{req.operator}</TableCell>
                  <TableCell>{req.minValue ?? "-"}</TableCell>
                  <TableCell>{req.maxValue ?? "-"}</TableCell>
                  <TableCell>{req.isRequired ? t("yes") : t("no")}</TableCell>
                  <TableCell>{req.note ?? req.rawText ?? "-"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <SectionHeader title={t("sources")} />
        </CardHeader>
        <CardContent>
          <ul className="space-y-2">
            {data.sources.length === 0 ? <li className="text-sm text-muted-foreground">{t("noSources")}</li> : null}
            {data.sources.map((source) => (
              <li key={source.id} className="text-sm">
                <a href={source.url} target="_blank" rel="noreferrer" className="font-medium text-primary hover:underline">
                  {source.title}
                </a>
                <span className="text-muted-foreground">
                  {" "}
                  ({source.publishedAt ? new Date(source.publishedAt).toLocaleDateString(intlLocale) : t("noPublishDate")})
                </span>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <SectionHeader title={t("reportIssue")} />
        </CardHeader>
        <CardContent>
          <ReportIssueForm programId={data.id} />
        </CardContent>
      </Card>
    </section>
  );
}
