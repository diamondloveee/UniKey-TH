const DEFAULT_OUTDATED_THRESHOLD_DAYS = 30;

export function getOutdatedThresholdDays() {
  const raw = process.env.OUTDATED_THRESHOLD_DAYS;
  const parsed = raw ? Number(raw) : Number.NaN;
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return DEFAULT_OUTDATED_THRESHOLD_DAYS;
  }
  return parsed;
}

export function isOutdated(lastCheckedAt?: Date | null) {
  if (!lastCheckedAt) return true;
  const thresholdDays = getOutdatedThresholdDays();
  const elapsedMs = Date.now() - lastCheckedAt.getTime();
  return elapsedMs > thresholdDays * 24 * 60 * 60 * 1000;
}

export function buildTrustMeta(params: {
  verified: boolean;
  verifiedAt?: Date | null;
  verifiedBy?: string | null;
  lastCheckedAt?: Date | null;
}) {
  const lastCheckedAt = params.lastCheckedAt ?? null;
  return {
    verified: params.verified,
    verifiedAt: params.verifiedAt ?? null,
    verifiedBy: params.verifiedBy ?? null,
    lastCheckedAt,
    outdated: isOutdated(lastCheckedAt)
  };
}
