import { cookies } from "next/headers";
import { hasLocale } from "next-intl";
import { redirect } from "next/navigation";
import { routing } from "@/i18n/routing";

export default async function RootRedirectPage() {
  const cookieStore = await cookies();
  const preferredLocale = cookieStore.get("NEXT_LOCALE")?.value;
  const locale = hasLocale(routing.locales, preferredLocale) ? preferredLocale : routing.defaultLocale;

  redirect(`/${locale}`);
}
