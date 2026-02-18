"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

type ReportIssueFormProps = {
  programId: number;
};

export function ReportIssueForm({ programId }: ReportIssueFormProps) {
  const t = useTranslations("reportIssue");
  const [message, setMessage] = useState("");
  const [reporterEmail, setReporterEmail] = useState("");
  const [suggestedUrl, setSuggestedUrl] = useState("");
  const [status, setStatus] = useState<string | null>(null);

  async function onSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setStatus(t("submitting"));
    const res = await fetch("/api/public/issues", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ programId, message, reporterEmail, suggestedUrl })
    });
    const data = await res.json();
    if (!res.ok) {
      setStatus(t("failed", { error: data.error ?? t("unknownError") }));
      return;
    }
    setMessage("");
    setReporterEmail("");
    setSuggestedUrl("");
    setStatus(t("success"));
  }

  return (
    <form onSubmit={onSubmit} className="space-y-3">
      <Textarea placeholder={t("placeholderMessage")} value={message} onChange={(event) => setMessage(event.target.value)} minLength={5} required />
      <Input placeholder={t("emailOptional")} value={reporterEmail} onChange={(event) => setReporterEmail(event.target.value)} />
      <Input placeholder={t("urlOptional")} value={suggestedUrl} onChange={(event) => setSuggestedUrl(event.target.value)} />
      <Button type="submit" variant="outline">
        {t("submit")}
      </Button>
      {status ? <Badge variant="secondary">{status}</Badge> : null}
    </form>
  );
}
