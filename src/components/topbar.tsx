"use client";

import { useLocale, useTranslations } from "next-intl";
import NextLink from "next/link";
import { usePathname as useRawPathname, useSearchParams } from "next/navigation";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/explore", key: "explore" },
  { href: "/profile", key: "profile" },
  { href: "/admin", key: "admin" },
  { href: "/login", key: "login" }
] as const;

function isActive(pathname: string, href: string) {
  if (href === "/admin") return pathname.startsWith("/admin");
  if (href === "/explore") return pathname === "/explore" || pathname.startsWith("/program/");
  return pathname.startsWith(href);
}

export function Topbar({ locale }: { locale?: string }) {
  const t = useTranslations("nav");
  const activeLocale = useLocale();
  const currentLocale = locale ?? activeLocale;
  const rawPathname = useRawPathname();
  const normalizedRawPathname = rawPathname || "/";
  const searchParams = useSearchParams();
  const pathname = (normalizedRawPathname.replace(/^\/(th|en)(?=\/|$)/, "") || "/") as string;
  const query = searchParams.toString();
  const thHref = `/th${pathname === "/" ? "" : pathname}${query ? `?${query}` : ""}`;
  const enHref = `/en${pathname === "/" ? "" : pathname}${query ? `?${query}` : ""}`;

  return (
    <header className="sticky top-0 z-40 border-b bg-background/90 backdrop-blur">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4 px-6 py-4">
        <Link href="/" className="text-base font-semibold tracking-tight">
          {t("brand")}
        </Link>

        <div className="flex items-center gap-3">
          <nav className="flex items-center gap-1 rounded-lg border bg-card p-1">
            {navItems.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground",
                  isActive(pathname, item.href) && "bg-accent text-accent-foreground"
                )}
              >
                {t(item.key)}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-1 rounded-lg border bg-card p-1">
            <NextLink
              href={thHref}
              className={cn(
                "rounded-md px-2.5 py-1 text-xs font-semibold",
                currentLocale === "th" ? "bg-accent text-accent-foreground" : "text-muted-foreground"
              )}
            >
              TH
            </NextLink>
            <NextLink
              href={enHref}
              className={cn(
                "rounded-md px-2.5 py-1 text-xs font-semibold",
                currentLocale === "en" ? "bg-accent text-accent-foreground" : "text-muted-foreground"
              )}
            >
              EN
            </NextLink>
          </div>
        </div>
      </div>
    </header>
  );
}
