/** 날짜는 "2026-12-30" 문자열로 다룬다. 서버와 기기의 시간대가 달라도 같은 날이 되도록 한국 시간을 기준으로 한다. */
const SEOUL = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Seoul", year: "numeric", month: "2-digit", day: "2-digit" });
export const today = () => SEOUL.format(new Date());

const pad = (n: number) => String(n).padStart(2, "0");

export function isDate(v: unknown): v is string {
  if (typeof v !== "string" || !/^(19|20)\d\d-\d\d-\d\d$/.test(v)) return false;
  const date = new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(v);
}

/** "2026-12" */
export const isMonth = (v: unknown): v is string => typeof v === "string" && /^(19|20)\d\d-(0[1-9]|1[0-2])$/.test(v);

export function shiftMonth(month: string, by: number) {
  const [y, m] = month.split("-").map(Number);
  const index = y * 12 + (m - 1) + by;
  return `${Math.floor(index / 12)}-${pad((index % 12) + 1)}`;
}

/** 일요일부터 시작하는 한 달. 앞쪽 빈칸은 null. */
export function monthDays(month: string): (string | null)[] {
  const [y, m] = month.split("-").map(Number);
  const first = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
  const count = new Date(Date.UTC(y, m, 0)).getUTCDate();
  return [...Array<null>(first).fill(null), ...Array.from({ length: count }, (_, i) => `${month}-${pad(i + 1)}`)];
}

export const dayName = (date: string) => `${Number(date.slice(5, 7))}월 ${Number(date.slice(8))}일`;
