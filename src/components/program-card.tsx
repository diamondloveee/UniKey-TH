import type { Requirement } from "@prisma/client";
import { ArrowUpRight } from "lucide-react";
import { Link } from "@/i18n/navigation";
import { TrustBadge } from "@/components/trust-badge";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";

type ProgramCardProps = {
  program: {
    slug: string;
    university: string;
    faculty: string | null;
    programName: string;
    round: string;
    year: number;
    field: string | null;
    requirements: Requirement[];
    trust: {
      verified: boolean;
      outdated: boolean;
      lastCheckedAt: Date | string | null;
    };
  };
  labels: {
    roundYear: string;
    requirementsSnapshot: string;
    noRequirements: string;
    viewDetails: string;
  };
};

export function ProgramCard({ program, labels }: ProgramCardProps) {
  return (
    <Card className="h-full">
      <CardHeader className="gap-3 pb-4">
        <div className="flex items-start justify-between gap-4">
          <div className="space-y-1">
            <CardTitle className="text-xl">{program.programName}</CardTitle>
            <p className="text-sm text-muted-foreground">
              {program.university}
              {program.faculty ? ` · ${program.faculty}` : ""}
            </p>
          </div>
          <Badge variant="secondary">{labels.roundYear}</Badge>
        </div>
        <TrustBadge verified={program.trust.verified} outdated={program.trust.outdated} lastCheckedAt={program.trust.lastCheckedAt} />
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="space-y-2">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{labels.requirementsSnapshot}</p>
          <ul className="space-y-1">
            {program.requirements.slice(0, 4).map((requirement) => (
              <li key={requirement.id} className="flex items-center gap-2 text-sm">
                <span className="h-1.5 w-1.5 rounded-full bg-primary" />
                <span>
                  {requirement.kind}
                  {requirement.minValue !== null ? ` >= ${requirement.minValue}` : ""}
                  {requirement.maxValue !== null ? ` <= ${requirement.maxValue}` : ""}
                </span>
              </li>
            ))}
            {program.requirements.length === 0 ? <li className="text-sm text-muted-foreground">{labels.noRequirements}</li> : null}
          </ul>
        </div>
        <Button asChild variant="outline" className="w-full justify-between">
          <Link href={`/program/${program.slug}`}>
            {labels.viewDetails}
            <ArrowUpRight className="h-4 w-4" />
          </Link>
        </Button>
      </CardContent>
    </Card>
  );
}
