
/**
 * Database Abstraction Layer
 */
import { db } from './firebase';

export interface DbConfig {
  url: string;
  key: string;
  provider: string;
}

/**
 * LIVE MODE SWITCH
 * Set to true to enable Live Firestore connectivity across the project.
 */
export const DB_LIVE = true;

/**
 * Retrieves database configuration from environment variables.
 * Updated to detect Firestore initialization status and active LIVE flag.
 */
export const getDbConfig = (): DbConfig => {
  const isFirestoreReady = !!db;
  const mode = DB_LIVE ? "LIVE" : "DRY-RUN";
  
  return {
    url: (process.env as any).DB_URL || (isFirestoreReady ? `INITIALIZED (${mode})` : "NOT_CONFIGURED"),
    key: (process.env as any).DB_API_KEY || (isFirestoreReady ? `INITIALIZED (${mode})` : "NOT_CONFIGURED"),
    provider: (process.env as any).DB_PROVIDER || (isFirestoreReady ? `Firestore (${mode})` : "unspecified"),
  };
};
