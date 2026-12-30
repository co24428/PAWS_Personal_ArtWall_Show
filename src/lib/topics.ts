/** 그릴 거리. 그림에는 번호로 저장되므로 순서를 바꾸거나 지우지 말고 뒤에만 더한다. */
export const TOPICS = [
  "창밖으로 보이는 풍경", "오늘 먹은 것 중 가장 맛있던 것", "비 오는 날의 거리", "내 책상 위", "가장 오래 쓴 물건", "잠든 동물",
  "어릴 적 살던 집", "신발장에서 고른 한 켤레", "좋아하는 컵", "나무 한 그루", "거울 속의 나", "퇴근길에 본 장면",
  "냉장고 속 재료들", "하늘의 구름", "내 손", "단골 카페", "여행지에서 가져온 것", "바다", "화분 하나", "오래된 골목",
  "좋아하는 노래의 장면", "시장 풍경", "버스 창가 자리", "계절의 과일", "우산", "달이 뜬 밤", "가장 편한 의자", "친구의 옆모습",
  "가방 속 물건들", "숲길", "지붕들", "겨울 간식", "빨래가 널린 풍경", "새 한 마리", "다리가 있는 풍경", "창가의 빛",
  "좋아하는 옷", "주전자나 냄비", "꽃 한 송이", "길고양이", "도서관이나 서점", "가로등 아래", "내가 만든 요리", "자전거",
  "산이 보이는 곳", "잃어버린 물건", "꿈에서 본 장면", "문 하나", "아침 햇살", "모자를 쓴 사람", "물속 풍경", "케이크 한 조각",
  "계단", "좋아하는 색 하나로만", "선 하나로 이어 그리기", "눈 내린 날", "기차역", "장난감", "낙엽", "우체통과 편지",
  "빵집 진열대", "안경", "강가 산책", "악기", "상상 속 동물", "10년 뒤의 나", "가족의 뒷모습", "작은 창문", "라면 한 그릇",
  "비밀 기지", "별자리", "시계", "놀이터", "조개껍데기", "한옥", "텐트와 모닥불", "열쇠", "나비나 벌레", "촛불", "오늘의 기분을 색으로",
  "안 쓰는 손으로 그리기", "우주에서 온 손님", "좋아하는 영화의 장면", "지금 들리는 소리",
] as const;

export const isTopic = (v: unknown): v is number => Number.isInteger(v) && (v as number) >= 0 && (v as number) < TOPICS.length;

/** 주소의 ?topic=3 */
export const parseTopic = (v: unknown) => (typeof v === "string" && /^\d{1,4}$/.test(v) && isTopic(Number(v)) ? Number(v) : null);

const monthIndex = (month: string) => {
  const [y, m] = month.split("-").map(Number);
  return y * 12 + m - 1;
};

/** 이달의 주제. 모두에게 같고, 목록을 한 바퀴 돌 때까지 겹치지 않는다. */
export const topicOfMonth = (month: string) => (monthIndex(month) * 29) % TOPICS.length;

/** 이달의 주사위. 1~20번 면에 놓인 주제로, 달마다 바뀐다. */
export function diceOf(month: string): number[] {
  let seed = monthIndex(month) * 2654435761;
  const random = () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const pool = TOPICS.map((_, i) => i).filter((i) => i !== topicOfMonth(month));
  return Array.from({ length: 20 }, () => pool.splice(Math.floor(random() * pool.length), 1)[0]);
}
