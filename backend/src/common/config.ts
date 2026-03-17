export function getRequiredEnv(name: string): string {
  const value = process.env[name];

  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }

  return value;
}

export function getDatabasePort(): number {
  return Number.parseInt(process.env.DB_PORT ?? '5432', 10);
}

export function getJwtSecret(): string {
  return getRequiredEnv('JWT_SECRET');
}
