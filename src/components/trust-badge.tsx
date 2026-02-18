"use client";

import { useLocale, useTranslations } from "next-intl";
import { ShieldCheck, ShieldAlert, Clock3 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type TrustBadgeProps = {
  verified: boolean;
  outdated: boolean;
  lastCheckedAt: Date | string | null;
  className?: string;
};

function mapIntlLocale(locale: string) {
  return locale === "th" ? "th-TH" : "en-US";
}

export function TrustBadge({ verified, outdated, lastCheckedAt, className }: TrustBadgeProps) {
  const t = useTranslations("trust");
  const locale = useLocale();
  const checkedText = lastCheckedAt ? new Date(lastCheckedAt).toLocaleDateString(mapIntlLocale(locale)) : "-";

  if (!verified) {
    return (
      <div className={cn("flex items-center gap-2", className)}>
        <Badge variant="warning" className="gap-1">
          <ShieldAlert className="h-3.5 w-3.5" />
          {t("unverified")}
        </Badge>
        <span className="text-xs text-muted-foreground">{t("checked", { date: checkedText })}</span>
      </div>
    );
  }

  if (outdated) {
    return (
      <div className={cn("flex items-center gap-2", className)}>
        <Badge variant="warning" className="gap-1">
          <Clock3 className="h-3.5 w-3.5" />
          {t("verifiedOutdated")}
        </Badge>
        <span className="text-xs text-muted-foreground">{t("checked", { date: checkedText })}</span>
      </div>
    );
  }

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <Badge variant="success" className="gap-1">
        <ShieldCheck className="h-3.5 w-3.5" />
        {t("verified")}
      </Badge>
      <span className="text-xs text-muted-foreground">{t("checked", { date: checkedText })}</span>
    </div>
  );
}
