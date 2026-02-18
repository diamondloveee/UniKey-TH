import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { AdminSessionActions } from "@/components/admin-session-actions";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Link } from "@/i18n/navigation";
import { cn } from "@/lib/utils";

export default async function AdminLayout({
  children,
  params
}: {
  children: React.ReactNode;
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const session = await auth();
  const t = await getTranslations("admin");

  if (!session?.user) {
    redirect(`/${locale}/login?next=/admin`);
  }

  return (
    <section className="space-y-6">
      <Card>
        <CardContent className="flex flex-wrap items-center justify-between gap-4 p-4">
          <div className="flex flex-wrap items-center gap-2">
            <Link href="/admin/dashboard" className={cn(buttonVariants({ variant: "secondary", size: "sm" }))}>
              {t("dashboard")}
            </Link>
            <Link href="/admin/console" className={cn(buttonVariants({ variant: "outline", size: "sm" }))}>
              {t("console")}
            </Link>
            <Link href="/explore" className={cn(buttonVariants({ variant: "ghost", size: "sm" }))}>
              {t("publicExplore")}
            </Link>
          </div>
          <div className="flex items-center gap-3">
            <p className="text-sm text-muted-foreground">{session.user.email}</p>
            <AdminSessionActions />
          </div>
        </CardContent>
      </Card>
      {children}
    </section>
  );
}
