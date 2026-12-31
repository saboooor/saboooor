import { drizzle, type DrizzleD1Database } from 'drizzle-orm/d1';
import * as DatabaseSchema from '../../drizzle/schema';

export * from '../../drizzle/schema';
export type AppDatabase = DrizzleD1Database<typeof DatabaseSchema>;

// Worker modules can outlive a request and its bindings.
export function getDB(env?: Pick<Env, 'music'>) {
  return env?.music
    ? drizzle(env.music, { schema: DatabaseSchema })
    : undefined;
}
