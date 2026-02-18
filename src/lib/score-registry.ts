export type ScoreDefinition = {
  label: string;
  min: number;
  max: number;
};

const STATIC_SCORE_REGISTRY: Record<string, ScoreDefinition> = {
  GPAX: { label: "GPAX", min: 0, max: 4 },
  TGAT: { label: "TGAT", min: 0, max: 300 },
  TPAT1: { label: "TPAT1", min: 0, max: 100 },
  TPAT2: { label: "TPAT2", min: 0, max: 100 },
  TPAT3: { label: "TPAT3", min: 0, max: 100 },
  TPAT4: { label: "TPAT4", min: 0, max: 100 },
  TPAT5: { label: "TPAT5", min: 0, max: 100 },
  IELTS: { label: "IELTS", min: 0, max: 9 },
  TOEFL_IBT: { label: "TOEFL iBT", min: 0, max: 120 },
  SAT: { label: "SAT", min: 400, max: 1600 }
};

export function resolveScoreDefinition(kind: string): ScoreDefinition | null {
  const normalized = kind.trim().toUpperCase();
  if (STATIC_SCORE_REGISTRY[normalized]) {
    return STATIC_SCORE_REGISTRY[normalized];
  }
  if (normalized.startsWith("A_LEVEL:")) {
    const subject = normalized.slice("A_LEVEL:".length).trim();
    if (!subject) return null;
    return {
      label: `A-Level ${subject}`,
      min: 0,
      max: 100
    };
  }
  return null;
}

export function isValidScoreKind(kind: string) {
  return resolveScoreDefinition(kind) !== null;
}

export function normalizeTo100(kind: string, rawValue: number): number {
  const def = resolveScoreDefinition(kind);
  if (!def) {
    throw new Error(`Unknown score kind: ${kind}`);
  }
  const clamped = Math.max(def.min, Math.min(rawValue, def.max));
  const ratio = (clamped - def.min) / (def.max - def.min);
  return Number((ratio * 100).toFixed(4));
}
