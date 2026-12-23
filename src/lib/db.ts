import "server-only";
import postgres from "postgres";
import { requireEnv } from "./env";

const globalForDb = globalThis as unknown as { sql?: postgres.Sql };

/** 첫 사용 시점에 연결한다. 빌드할 때는 DB가 필요 없다. */
export function db(): postgres.Sql {
  if (!globalForDb.sql) {
    const url = requireEnv("DATABASE_URL");
    const isLocal = ["localhost", "127.0.0.1"].includes(new URL(url).hostname);
    globalForDb.sql = postgres(url, {
      ssl: isLocal ? false : "require",
      prepare: false, // Supabase 트랜잭션 풀러는 prepared statement를 지원하지 않는다
      max: 5,
      idle_timeout: 20,
    });
  }
  return globalForDb.sql;
}
