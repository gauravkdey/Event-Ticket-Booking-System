export interface AppConfig {
  nodeEnv: string;
  port: number;
  databaseUrl: string;
  jwtSecret: string;
  jwtExpiresIn: string;
  bcryptRounds: number;
  corsOrigin: string;
  autoSeed: boolean;
  /** Folder with the built frontend. When set, the API also serves the website. */
  staticDir?: string;
}

/** Reads configuration from environment variables, failing fast on unsafe production settings. */
export function loadConfig(env: NodeJS.ProcessEnv = process.env): AppConfig {
  const nodeEnv = env.NODE_ENV ?? 'development';
  const jwtSecret = env.JWT_SECRET ?? (nodeEnv === 'production' ? '' : 'dev-only-secret-change-me');
  if (!jwtSecret) throw new Error('JWT_SECRET must be set when NODE_ENV=production');
  return {
    nodeEnv,
    port: Number(env.PORT ?? 4000),
    databaseUrl: env.DATABASE_URL ?? 'file:./dev.db',
    jwtSecret,
    jwtExpiresIn: env.JWT_EXPIRES_IN ?? '7d',
    bcryptRounds: Number(env.BCRYPT_ROUNDS ?? 10),
    corsOrigin: env.CORS_ORIGIN ?? 'http://localhost:5173',
    // Development starts with demo data so the app is usable immediately; production only if asked.
    autoSeed: env.AUTO_SEED !== undefined ? env.AUTO_SEED === 'true' : nodeEnv === 'development',
    staticDir: env.STATIC_DIR,
  };
}
