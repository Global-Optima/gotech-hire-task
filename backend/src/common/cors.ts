function getConfiguredOrigins(): string[] {
  return (process.env.FRONTEND_URL || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

export function isAllowedCorsOrigin(origin?: string): boolean {
  if (!origin) {
    return true;
  }

  const configuredOrigins = getConfiguredOrigins();
  return configuredOrigins.length === 0 || configuredOrigins.includes(origin);
}

export const corsOriginDelegate = (
  origin: string | undefined,
  callback: (error: Error | null, allow?: boolean) => void,
): void => {
  callback(null, isAllowedCorsOrigin(origin));
};
