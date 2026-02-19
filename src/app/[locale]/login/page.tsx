import { Suspense } from "react";
import { getTranslations } from "next-intl/server";
import { redirect } from "next/navigation";
import { auth } from "@/auth";
import { LoginForm } from "@/components/login-form";
import { PageHeader } from "@/components/page-header";

export default async function LoginPage({
  params
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  const t = await getTranslations("login");
  const session = await auth();

  if (session?.user) {
    redirect(`/${locale}/admin`);
  }

  return (
    <section className="space-y-6">
      <PageHeader title={t("pageTitle")} description={t("pageDescription")} />
      <div className="grid min-h-[50vh] place-items-center">
        <Suspense>
          <LoginForm />
        </Suspense>
      </div>
    </section>
  );
}
