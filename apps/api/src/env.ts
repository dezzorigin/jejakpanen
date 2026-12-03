export interface AppBindings {
  DB: D1Database;
  PHOTOS: R2Bucket;
  SESSION_SECRET: string;
  ALLOWED_ORIGINS?: string;
}

export interface AppVariables {
  userId: string;
}

export type AppEnv = {
  Bindings: AppBindings;
  Variables: AppVariables;
};
