export const SYSTEM_STORAGE_LIMIT_GB = 15;
export const GIB_IN_BYTES = 1024 * 1024 * 1024;
export const SYSTEM_STORAGE_LIMIT_BYTES =
  SYSTEM_STORAGE_LIMIT_GB * GIB_IN_BYTES;

function sanitizeNonNegativeBytes(value: unknown): number {
  if (typeof value === "bigint") {
    return value > BigInt(0) ? Number(value) : 0;
  }
  const numeric = typeof value === "number" ? value : Number(value);
  if (!Number.isFinite(numeric) || numeric <= 0) {
    return 0;
  }
  return Math.floor(numeric);
}

export function getSystemStorageLimitBytes(): number {
  const envGb =
    process.env.NEXT_PUBLIC_STORAGE_LIMIT_GB ?? process.env.STORAGE_LIMIT_GB;

  if (envGb !== undefined && envGb.trim() !== "") {
    const parsedGb = Number(envGb.trim());
    if (Number.isFinite(parsedGb) && parsedGb > 0 && parsedGb <= 1024) {
      return Math.floor(parsedGb * GIB_IN_BYTES);
    }
  }

  return SYSTEM_STORAGE_LIMIT_BYTES;
}

export function calculateStorageUsagePercent(
  usedBytes: unknown,
  limitBytes: unknown = getSystemStorageLimitBytes()
): number {
  const safeUsed = sanitizeNonNegativeBytes(usedBytes);
  const safeLimit = sanitizeNonNegativeBytes(limitBytes);

  if (safeLimit <= 0 || safeUsed <= 0) {
    return 0;
  }

  const rawPercent = (safeUsed / safeLimit) * 100;
  if (!Number.isFinite(rawPercent) || rawPercent <= 0) {
    return 0;
  }

  // Muestra al menos 1% si ya hay bytes usados pero el redondeo es < 0.5%
  if (rawPercent > 0 && rawPercent < 1) {
    return 1;
  }

  return Math.min(100, Math.round(rawPercent));
}

export function getRemainingStorageBytes(
  usedBytes: unknown,
  limitBytes: unknown = getSystemStorageLimitBytes()
): number {
  const safeUsed = sanitizeNonNegativeBytes(usedBytes);
  const safeLimit = sanitizeNonNegativeBytes(limitBytes);

  return Math.max(0, safeLimit - safeUsed);
}

export function canFitWithinStorageLimit(
  currentUsedBytes: unknown,
  incomingFileBytes: unknown,
  limitBytes: unknown = getSystemStorageLimitBytes()
): boolean {
  const safeUsed = sanitizeNonNegativeBytes(currentUsedBytes);
  const safeIncoming = sanitizeNonNegativeBytes(incomingFileBytes);
  const safeLimit = sanitizeNonNegativeBytes(limitBytes);

  if (safeIncoming <= 0) {
    return false;
  }

  return safeUsed + safeIncoming <= safeLimit;
}