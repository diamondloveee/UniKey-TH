"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { PageHeader } from "@/components/page-header";
import { SectionHeader } from "@/components/section-header";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";

type Method = "GET" | "POST" | "PUT" | "PATCH";

const PROGRAM_TEMPLATE = JSON.stringify(
  {
    slug: "cu-eng-com-2569-r3",
    university: "Chulalongkorn University",
    faculty: "Engineering",
    programName: "Computer Engineering",
    round: "3",
    year: 2569,
    field: "STEM",
    description: "Sample description",
    deadlineText: "Apply before 15 Apr 2569"
  },
  null,
  2
);

const REQUIREMENTS_TEMPLATE = JSON.stringify(
  {
    items: [
      {
        group: "MINIMUM",
        kind: "TGAT",
        operator: "GTE",
        minValue: 50,
        isRequired: true,
        note: "TGAT minimum"
      }
    ]
  },
  null,
  2
);

const SOURCES_TEMPLATE = JSON.stringify(
  {
    items: [
      {
        title: "Official announcement",
        url: "https://example.com/announcement.pdf",
        publishedAt: "2026-01-10T00:00:00.000Z"
      }
    ]
  },
  null,
  2
);

export function AdminConsole() {
  const t = useTranslations("admin");
  const [programId, setProgramId] = useState("");
  const [programPayload, setProgramPayload] = useState(PROGRAM_TEMPLATE);
  const [requirementsPayload, setRequirementsPayload] = useState(REQUIREMENTS_TEMPLATE);
  const [sourcesPayload, setSourcesPayload] = useState(SOURCES_TEMPLATE);
  const [csvPayload, setCsvPayload] = useState("slug,university,programName,round,year\n");
  const [responseText, setResponseText] = useState(t("ready"));
  const [loading, setLoading] = useState(false);

  async function callApi(method: Method, path: string, body?: unknown) {
    setLoading(true);
    setResponseText(t("running"));
    try {
      const res = await fetch(path, {
        method,
        headers: { "Content-Type": "application/json" },
        body: body === undefined ? undefined : JSON.stringify(body)
      });
      const data = await res.json().catch(() => ({}));
      setResponseText(JSON.stringify({ status: res.status, data }, null, 2));
    } catch (error) {
      setResponseText(String(error));
    } finally {
      setLoading(false);
    }
  }

  function parseJson(payload: string) {
    return JSON.parse(payload) as Record<string, unknown>;
  }

  return (
    <section className="space-y-4">
      <PageHeader title={t("consoleTitle")} description={t("consoleDescription")} />

      <Card>
        <CardHeader>
          <SectionHeader title={t("createProgram")} />
          <CardDescription>{t("createProgramDesc")}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <Textarea rows={10} value={programPayload} onChange={(event) => setProgramPayload(event.target.value)} />
          <Button onClick={() => callApi("POST", "/api/admin/programs", parseJson(programPayload))} disabled={loading}>
            {t("createProgram")}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <SectionHeader title={t("updatePublishVerify")} />
        </CardHeader>
        <CardContent className="space-y-3">
          <Input placeholder={t("programId")} value={programId} onChange={(event) => setProgramId(event.target.value)} />
          <div className="flex flex-wrap gap-2">
            <Button variant="outline" onClick={() => callApi("PUT", `/api/admin/programs/${programId}`, parseJson(programPayload))} disabled={loading}>
              {t("update")}
            </Button>
            <Button variant="outline" onClick={() => callApi("PATCH", `/api/admin/programs/${programId}/status`, { status: "PUBLISHED" })} disabled={loading}>
              {t("publish")}
            </Button>
            <Button variant="outline" onClick={() => callApi("PATCH", `/api/admin/programs/${programId}/status`, { status: "DRAFT" })} disabled={loading}>
              {t("unpublish")}
            </Button>
            <Button variant="outline" onClick={() => callApi("PATCH", `/api/admin/programs/${programId}/verify`, { verified: true })} disabled={loading}>
              {t("verify")}
            </Button>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <SectionHeader title={t("replaceRequirements")} />
        </CardHeader>
        <CardContent className="space-y-3">
          <Textarea rows={10} value={requirementsPayload} onChange={(event) => setRequirementsPayload(event.target.value)} />
          <Button variant="outline" onClick={() => callApi("PUT", `/api/admin/programs/${programId}/requirements`, parseJson(requirementsPayload))} disabled={loading}>
            {t("saveRequirements")}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <SectionHeader title={t("replaceSources")} />
        </CardHeader>
        <CardContent className="space-y-3">
          <Textarea rows={8} value={sourcesPayload} onChange={(event) => setSourcesPayload(event.target.value)} />
          <Button variant="outline" onClick={() => callApi("PUT", `/api/admin/programs/${programId}/sources`, parseJson(sourcesPayload))} disabled={loading}>
            {t("saveSources")}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <SectionHeader title={t("csvImport")} />
        </CardHeader>
        <CardContent className="space-y-3">
          <Textarea rows={7} value={csvPayload} onChange={(event) => setCsvPayload(event.target.value)} />
          <Button variant="outline" onClick={() => callApi("POST", "/api/admin/import/csv", { csv: csvPayload })} disabled={loading}>
            {t("importCsv")}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <SectionHeader title={t("logsAndMetrics")} />
        </CardHeader>
        <CardContent className="flex flex-wrap gap-2">
          <Button variant="outline" onClick={() => callApi("GET", "/api/admin/logs?take=50")} disabled={loading}>
            {t("loadLogs")}
          </Button>
          <Button variant="outline" onClick={() => callApi("GET", "/api/admin/metrics")} disabled={loading}>
            {t("loadMetrics")}
          </Button>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <SectionHeader title={t("response")} />
        </CardHeader>
        <CardContent>
          <pre className="max-h-96 overflow-auto rounded-md border bg-muted/40 p-3 text-xs">{responseText}</pre>
        </CardContent>
      </Card>
    </section>
  );
}
