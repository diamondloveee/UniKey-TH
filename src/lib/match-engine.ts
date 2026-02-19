import type { RequirementOperator } from "@prisma/client";

export type MatchRequirement = {
  id: number;
  kind: string;
  operator: RequirementOperator;
  minValue: number | null;
  maxValue: number | null;
  isRequired: boolean;
};

export type MatchResult = {
  pass: boolean;
  missing: string[];
  belowMin: Array<{
    kind: string;
    actual: number;
    expected: string;
  }>;
};

function matchesOperator(
  operator: RequirementOperator,
  value: number,
  minValue: number | null,
  maxValue: number | null
) {
  switch (operator) {
    case "GTE":
      return minValue === null ? true : value >= minValue;
    case "LTE":
      return maxValue === null ? true : value <= maxValue;
    case "EQ":
      if (minValue !== null) return value === minValue;
      if (maxValue !== null) return value === maxValue;
      return true;
    default:
      return true;
  }
}

function expectedText(operator: RequirementOperator, minValue: number | null, maxValue: number | null) {
  if (operator === "GTE") return `>= ${minValue ?? "-"}`;
  if (operator === "LTE") return `<= ${maxValue ?? "-"}`;
  if (operator === "EQ") return `= ${minValue ?? maxValue ?? "-"}`;
  return "-";
}

export function evaluateMatch(
  requirements: MatchRequirement[],
  scores: Record<string, number | undefined>
): MatchResult {
  const missing: string[] = [];
  const belowMin: Array<{ kind: string; actual: number; expected: string }> = [];

  for (const req of requirements) {
    if (!req.isRequired) continue;
    const value = scores[req.kind];
    if (value === undefined || value === null || Number.isNaN(value)) {
      missing.push(req.kind);
      continue;
    }
    if (!matchesOperator(req.operator, value, req.minValue, req.maxValue)) {
      belowMin.push({
        kind: req.kind,
        actual: value,
        expected: expectedText(req.operator, req.minValue, req.maxValue)
      });
    }
  }

  return {
    pass: missing.length === 0 && belowMin.length === 0,
    missing,
    belowMin
  };
}
