"use client";

import { FormEvent, useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { usePathname, useRouter } from "@/i18n/navigation";
import { FilterCombobox, type FilterOption } from "@/components/filter-combobox";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { SectionHeader } from "@/components/section-header";
import { Switch } from "@/components/ui/switch";

type ExploreFiltersProps = {
  initialQ: string;
  roundOptions: FilterOption[];
  yearOptions: FilterOption[];
  fieldOptions: FilterOption[];
};

function parseBooleanQuery(value: string | null) {
  if (!value) return false;
  return value === "1" || value.toLowerCase() === "true";
}

export function ExploreFilters({ initialQ, roundOptions, yearOptions, fieldOptions }: ExploreFiltersProps) {
  const t = useTranslations("filters");
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const [query, setQuery] = useState(initialQ);

  useEffect(() => {
    setQuery(initialQ);
  }, [initialQ]);

  const activeParams = useMemo(
    () => ({
      round: searchParams.get("round") ?? "",
      year: searchParams.get("year") ?? "",
      field: searchParams.get("field") ?? "",
      verifiedOnly: parseBooleanQuery(searchParams.get("verifiedOnly")),
      hideOutdated: parseBooleanQuery(searchParams.get("hideOutdated"))
    }),
    [searchParams]
  );

  function updateParams(updates: Record<string, string | boolean | undefined>) {
    const params = new URLSearchParams(searchParams.toString());
    for (const [key, value] of Object.entries(updates)) {
      if (typeof value === "boolean") {
        if (value) params.set(key, "1");
        else params.delete(key);
        continue;
      }
      if (!value) params.delete(key);
      else params.set(key, value);
    }
    const next = params.toString();
    router.replace(next ? `${pathname}?${next}` : pathname);
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    updateParams({ q: query.trim() || undefined });
  }

  function clearAll() {
    setQuery("");
    router.replace(pathname);
  }

  return (
    <Card>
      <CardContent className="space-y-5 p-6">
        <SectionHeader
          title={t("searchAndFilters")}
          actions={
            <Button variant="ghost" size="sm" onClick={clearAll}>
              {t("clearFilters")}
            </Button>
          }
        />

        <form className="flex gap-3" onSubmit={onSubmit}>
          <Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder={t("searchPlaceholder")} className="h-11" />
          <Button type="submit" size="lg">
            {t("searchButton")}
          </Button>
        </form>

        <div className="grid gap-3 md:grid-cols-3">
          <div className="space-y-2">
            <Label>{t("round")}</Label>
            <FilterCombobox value={activeParams.round} onChange={(value) => updateParams({ round: value })} options={roundOptions} placeholder={t("allRounds")} />
          </div>
          <div className="space-y-2">
            <Label>{t("year")}</Label>
            <FilterCombobox value={activeParams.year} onChange={(value) => updateParams({ year: value })} options={yearOptions} placeholder={t("allYears")} />
          </div>
          <div className="space-y-2">
            <Label>{t("field")}</Label>
            <FilterCombobox value={activeParams.field} onChange={(value) => updateParams({ field: value })} options={fieldOptions} placeholder={t("allFields")} />
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-6">
          <label className="flex items-center gap-2">
            <Switch checked={activeParams.verifiedOnly} onCheckedChange={(checked) => updateParams({ verifiedOnly: checked })} />
            <span className="text-sm">{t("verifiedOnly")}</span>
          </label>
          <label className="flex items-center gap-2">
            <Switch checked={activeParams.hideOutdated} onCheckedChange={(checked) => updateParams({ hideOutdated: checked })} />
            <span className="text-sm">{t("hideOutdated")}</span>
          </label>
        </div>
      </CardContent>
    </Card>
  );
}
