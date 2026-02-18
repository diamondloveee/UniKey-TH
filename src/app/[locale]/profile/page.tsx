"use client";

import { useMemo, useState } from "react";
import { useTranslations } from "next-intl";
import { Link } from "@/i18n/navigation";
import { PageHeader } from "@/components/page-header";
import { SectionHeader } from "@/components/section-header";
import { TrustBadge } from "@/components/trust-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

type MatchItem = {
  id: number;
  slug: string;
  programName: string;
  university: string;
  faculty: string | null;
  round: string;
  year: number;
  trust: {
    verified: boolean;
    outdated: boolean;
    lastCheckedAt: string | null;
  };
  result: {
    pass: boolean;
    missing: string[];
    belowMin: Array<{ kind: string; actual: number; expected: string }>;
  };
};

type MatchResponse = {
  summary: {
    total: number;
    pass: number;
    near: number;
    notPass: number;
    nearThresholdPercent: number;
  };
  categories: {
    pass: MatchItem[];
    near: MatchItem[];
    notPass: MatchItem[];
  };
};

const SCORE_GROUPS = [
  {
    titleKey: "core",
    keys: [
      { key: "GPAX", label: "GPAX (0-4)" },
      { key: "TGAT", label: "TGAT" }
    ]
  },
  {
    titleKey: "tpat",
    keys: [
      { key: "TPAT1", label: "TPAT 1" },
      { key: "TPAT2", label: "TPAT 2" },
      { key: "TPAT3", label: "TPAT 3" },
      { key: "TPAT4", label: "TPAT 4" },
      { key: "TPAT5", label: "TPAT 5" }
    ]
  },
  {
    titleKey: "alevel",
    keys: [
      { key: "A_LEVEL:MATH1", label: "A-Level Math 1" },
      { key: "A_LEVEL:ENG", label: "A-Level English" },
      { key: "A_LEVEL:SCI", label: "A-Level Science" }
    ]
  },
  {
    titleKey: "international",
    keys: [
      { key: "IELTS", label: "IELTS" },
      { key: "TOEFL_IBT", label: "TOEFL iBT" },
      { key: "SAT", label: "SAT" }
    ]
  }
] as const;

export default function ProfilePage() {
  const t = useTranslations("profile");
  const [q, setQ] = useState("");
  const [round, setRound] = useState("");
  const [year, setYear] = useState("");
  const [scores, setScores] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<MatchResponse | null>(null);
  const [activeTab, setActiveTab] = useState("pass");

  const scorePayload = useMemo(
    () =>
      Object.fromEntries(
        Object.entries(scores)
          .filter(([, value]) => value.trim() !== "")
          .map(([kind, value]) => [kind, Number(value)])
      ),
    [scores]
  );

  async function runMatch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setLoading(true);
    const res = await fetch("/api/public/match/bulk", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        q: q.trim() || undefined,
        round: round.trim() || undefined,
        year: year.trim() ? Number(year) : undefined,
        scores: scorePayload
      })
    });
    const data = (await res.json().catch(() => null)) as MatchResponse | { error?: string } | null;
    setLoading(false);
    if (!res.ok) {
      setError((data as { error?: string } | null)?.error ?? "Matching failed");
      return;
    }
    setResult(data as MatchResponse);
  }

  return (
    <section className="space-y-6">
      <PageHeader title={t("title")} description={t("description")} />

      <div className="grid gap-6 lg:grid-cols-[1.2fr_1fr]">
        <Card className="h-fit">
          <CardHeader>
            <CardTitle>{t("scoresAndFilters")}</CardTitle>
            <CardDescription>{t("filtersDescription")}</CardDescription>
          </CardHeader>
          <CardContent>
            <form className="space-y-6" onSubmit={runMatch}>
              <div className="grid gap-3 md:grid-cols-3">
                <div className="space-y-2">
                  <Label htmlFor="query">{t("programSearch")}</Label>
                  <Input id="query" value={q} onChange={(event) => setQ(event.target.value)} placeholder={t("optionalKeyword")} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="round">{t("round")}</Label>
                  <Input id="round" value={round} onChange={(event) => setRound(event.target.value)} placeholder={t("optional")} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="year">{t("year")}</Label>
                  <Input id="year" value={year} onChange={(event) => setYear(event.target.value)} placeholder={t("optional")} />
                </div>
              </div>

              {SCORE_GROUPS.map((group) => (
                <div key={group.titleKey} className="space-y-3">
                  <SectionHeader title={t(group.titleKey)} />
                  <div className="grid gap-3 sm:grid-cols-2">
                    {group.keys.map((field) => (
                      <div key={field.key} className="space-y-2">
                        <Label htmlFor={field.key}>{field.label}</Label>
                        <Input
                          id={field.key}
                          type="number"
                          step="any"
                          value={scores[field.key] ?? ""}
                          onChange={(event) => setScores((prev) => ({ ...prev, [field.key]: event.target.value }))}
                        />
                      </div>
                    ))}
                  </div>
                </div>
              ))}

              <div className="flex flex-wrap items-center gap-3">
                <Button type="submit" size="lg" disabled={loading}>
                  {loading ? t("runningMatch") : t("runMatch")}
                </Button>
                {error ? <Badge variant="destructive">{error}</Badge> : null}
              </div>
            </form>
          </CardContent>
        </Card>

        <Card className="min-h-[50vh]">
          <CardHeader>
            <CardTitle>{t("results")}</CardTitle>
            <CardDescription>
              {result
                ? t("resultSummary", {
                    total: result.summary.total,
                    pass: result.summary.pass,
                    near: result.summary.near,
                    fail: result.summary.notPass
                  })
                : t("resultsDescription")}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Tabs value={activeTab} onValueChange={setActiveTab}>
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="pass">{t("pass")}</TabsTrigger>
                <TabsTrigger value="near">{t("near")}</TabsTrigger>
                <TabsTrigger value="fail">{t("fail")}</TabsTrigger>
              </TabsList>
              <TabsContent value="pass">
                <ResultList items={result?.categories.pass ?? []} tone="success" />
              </TabsContent>
              <TabsContent value="near">
                <ResultList items={result?.categories.near ?? []} tone="warning" />
              </TabsContent>
              <TabsContent value="fail">
                <ResultList items={result?.categories.notPass ?? []} tone="destructive" />
              </TabsContent>
            </Tabs>
          </CardContent>
        </Card>
      </div>
    </section>
  );
}

function ResultList({
  items,
  tone
}: {
  items: MatchItem[];
  tone: "success" | "warning" | "destructive";
}) {
  const t = useTranslations("profile");

  if (items.length === 0) {
    return <p className="py-8 text-center text-sm text-muted-foreground">{t("noProgramsInCategory")}</p>;
  }

  return (
    <div className="space-y-3">
      {items.slice(0, 20).map((item) => (
        <Card key={item.id} className="border-dashed">
          <CardContent className="space-y-3 p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="space-y-1">
                <p className="text-sm font-semibold">{item.programName}</p>
                <p className="text-xs text-muted-foreground">
                  {item.university}
                  {item.faculty ? ` · ${item.faculty}` : ""}
                  {` · ${item.round}/${item.year}`}
                </p>
              </div>
              <Badge variant={tone}>{t(tone === "success" ? "pass" : tone === "warning" ? "near" : "fail")}</Badge>
            </div>
            <TrustBadge verified={item.trust.verified} outdated={item.trust.outdated} lastCheckedAt={item.trust.lastCheckedAt} />
            {item.result.missing.length > 0 ? <p className="text-xs text-muted-foreground">{t("missing")}: {item.result.missing.join(", ")}</p> : null}
            {item.result.belowMin.length > 0 ? (
              <p className="text-xs text-muted-foreground">
                {t("below")}: {item.result.belowMin.map((b) => `${b.kind} (${b.actual} vs ${b.expected})`).join(" | ")}
              </p>
            ) : null}
            <Button asChild size="sm" variant="outline">
              <Link href={`/program/${item.slug}`}>{t("viewProgram")}</Link>
            </Button>
          </CardContent>
        </Card>
      ))}
    </div>
  );
}
