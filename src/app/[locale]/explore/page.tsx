import { ProgramStatus } from "@prisma/client";
import { SearchX } from "lucide-react";
import { getTranslations } from "next-intl/server";
import { ExploreFilters } from "@/components/explore-filters";
import { PageHeader } from "@/components/page-header";
import { ProgramCard } from "@/components/program-card";
import { SectionHeader } from "@/components/section-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Link } from "@/i18n/navigation";
import { prisma } from "@/lib/prisma";
import { serializePublicProgram } from "@/lib/serializers";
import { getOutdatedThresholdDays } from "@/lib/trust";

function parseBooleanParam(value: string | undefined) {
  if (!value) return false;
  return value === "1" || value.toLowerCase() === "true";
}

export default async function ExplorePage({
  searchParams
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const t = await getTranslations("explore");
  const tFilters = await getTranslations("filters");
  const tCard = await getTranslations("programCard");

  const params = await searchParams;
  const q = (Array.isArray(params.q) ? params.q[0] : params.q ?? "").trim();
  const round = (Array.isArray(params.round) ? params.round[0] : params.round ?? "").trim();
  const yearRaw = (Array.isArray(params.year) ? params.year[0] : params.year ?? "").trim();
  const field = (Array.isArray(params.field) ? params.field[0] : params.field ?? "").trim();
  const verifiedOnly = parseBooleanParam((Array.isArray(params.verifiedOnly) ? params.verifiedOnly[0] : params.verifiedOnly) ?? undefined);
  const hideOutdated = parseBooleanParam((Array.isArray(params.hideOutdated) ? params.hideOutdated[0] : params.hideOutdated) ?? undefined);
  const year = yearRaw ? Number(yearRaw) : null;

  const outdatedThresholdDays = getOutdatedThresholdDays();
  const freshCutoff = new Date(Date.now() - outdatedThresholdDays * 24 * 60 * 60 * 1000);

  const [filterRows, programs] = await Promise.all([
    prisma.program.findMany({
      where: { status: ProgramStatus.PUBLISHED },
      select: { round: true, year: true, field: true }
    }),
    prisma.program.findMany({
      where: {
        status: ProgramStatus.PUBLISHED,
        ...(round ? { round } : {}),
        ...(year && Number.isInteger(year) ? { year } : {}),
        ...(field ? { field } : {}),
        ...(verifiedOnly ? { verified: true } : {}),
        ...(hideOutdated ? { lastCheckedAt: { gte: freshCutoff } } : {}),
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
      },
      include: {
        requirements: {
          where: { isRequired: true },
          orderBy: { id: "asc" }
        },
        sources: true
      },
      orderBy: [{ year: "desc" }, { programName: "asc" }],
      take: 120
    })
  ]);

  const roundOptions = [
    { value: "", label: tFilters("allRounds") },
    ...Array.from(new Set(filterRows.map((row) => row.round).filter(Boolean)))
      .sort((a, b) => a.localeCompare(b))
      .map((value) => ({ value, label: tFilters("roundOption", { value }) }))
  ];

  const yearOptions = [
    { value: "", label: tFilters("allYears") },
    ...Array.from(new Set(filterRows.map((row) => String(row.year))))
      .sort((a, b) => Number(b) - Number(a))
      .map((value) => ({ value, label: value }))
  ];

  const fieldOptions = [
    { value: "", label: tFilters("allFields") },
    ...Array.from(new Set(filterRows.map((row) => row.field).filter((value): value is string => Boolean(value))))
      .sort((a, b) => a.localeCompare(b))
      .map((value) => ({ value, label: value }))
  ];

  return (
    <section className="space-y-6">
      <PageHeader
        title={t("title")}
        description={t("description")}
        actions={
          <Button asChild variant="outline">
            <Link href="/profile">{t("openProfileMatch")}</Link>
          </Button>
        }
      />

      <ExploreFilters initialQ={q} roundOptions={roundOptions} yearOptions={yearOptions} fieldOptions={fieldOptions} />

      <SectionHeader title={t("programsCount", { count: programs.length })} />

      {programs.length === 0 ? (
        <Card className="border-dashed">
          <CardContent className="flex flex-col items-center gap-3 py-14 text-center">
            <div className="rounded-full bg-muted p-3">
              <SearchX className="h-6 w-6 text-muted-foreground" />
            </div>
            <h2 className="text-xl">{t("emptyTitle")}</h2>
            <p className="max-w-lg text-muted-foreground">{t("emptyDescription")}</p>
            <Button asChild variant="outline">
              <Link href="/admin/console">{t("openAdminConsole")}</Link>
            </Button>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {programs.map((program) => (
            <ProgramCard
              key={program.id}
              program={serializePublicProgram(program)}
              labels={{
                roundYear: tCard("roundYear", { round: program.round, year: program.year }),
                requirementsSnapshot: tCard("requirementsSnapshot"),
                noRequirements: tCard("noRequirements"),
                viewDetails: tCard("viewDetails")
              }}
            />
          ))}
        </div>
      )}
    </section>
  );
}
