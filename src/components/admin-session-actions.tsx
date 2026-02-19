"use client";

import { useLocale, useTranslations } from "next-intl";
import { signOut } from "next-auth/react";
import { Button } from "@/components/ui/button";

export function AdminSessionActions() {
  const t = useTranslations("session");
  const locale = useLocale();

  return (
    <Button
      variant="outline"
      size="sm"
      onClick={() =>
        signOut({
          callbackUrl: `/${locale}/login`
        })
      }
    >
      {t("signOut")}
    </Button>
  );
}
