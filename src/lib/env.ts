import "server-only";

export function requireEnv(name: "DATABASE_URL" | "CODE_SECRET"): string {
  const value = process.env[name];
  if (!value) throw new Error(`환경변수 ${name}이(가) 없습니다. .env.example을 참고하세요.`);
  return value;
}
