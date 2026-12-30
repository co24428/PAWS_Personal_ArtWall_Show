"use client";

import { useRolledTopic } from "@/lib/client/rolled-topic";
import { today } from "@/lib/dates";
import { topicOfMonth, TOPICS } from "@/lib/topics";
import { Chip } from "./chip";

/** 이달의 주제와 주사위로 받은 주제 중에서 고른다. 고르지 않아도 된다. */
export function TopicChips({ value, onChange }: { value: number | null; onChange: (topic: number | null) => void }) {
  const month = topicOfMonth(today().slice(0, 7));
  const rolled = useRolledTopic();
  const topics = [...new Set([month, rolled, value])].filter((t) => t !== null);
  return topics.map((t) => (
    <Chip key={t} light active={value === t} onClick={() => onChange(value === t ? null : t)}>
      {t === month && <span className="opacity-65">이달의 주제 </span>}{t === rolled && t !== month && <span className="opacity-65">주사위 </span>}{TOPICS[t]}
    </Chip>
  ));
}
