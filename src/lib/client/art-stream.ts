import { avoidRepeat, gapOf, shuffle, takeColumn, type Column, type View } from "../stream";
import type { StreamBatch, StreamItem } from "../types";

const AHEAD = 1.6; // 화면 폭의 몇 배만큼 미리 걸어 둘지
const BEHIND = 1.5; // 지나간 그림을 되돌려 볼 수 있게 남겨 둘 폭

export type StreamStatus = "loading" | "ready" | "empty" | "error";
type Snapshot = { columns: Column[]; status: StreamStatus };

/**
 * 오른쪽에서 왼쪽으로 끝없이 흐르는 그림 띠. 리액트 밖에서 위치를 계산하고, 걸린 그림이 바뀔 때만 알린다.
 * 매 프레임 위치는 track 요소에 바로 적용한다.
 */
export class ArtStream {
  private snapshot: Snapshot = { columns: [], status: "loading" };
  private listeners = new Set<() => void>();
  private view: View | null = null;
  private track: HTMLElement | null = null;
  private offset = 0;
  private velocity = 0;
  private end = 0;
  private nextKey = 0;
  private queue: StreamItem[] = [];
  private all: StreamItem[] | null = null; // 조건에 맞는 그림을 다 받았으면 다시 섞어 쓴다
  private query = "";
  private generation = 0;
  private fetching = false;

  subscribe = (listener: () => void) => {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  };
  getSnapshot = () => this.snapshot;

  private set(patch: Partial<Snapshot>) {
    this.snapshot = { ...this.snapshot, ...patch };
    this.listeners.forEach((l) => l());
  }

  /** 필터를 바꾸거나 처음 열 때. */
  open(query: string) {
    this.query = query;
    this.generation++;
    this.fetching = false;
    this.all = null;
    this.queue = [];
    this.restart();
    this.set({ status: "loading" });
    this.load();
  }

  attach(track: HTMLElement) {
    this.track = track;
    this.apply();
  }

  resize(view: View) {
    const before = this.view;
    if (before && Math.abs(before.width - view.width) < 1 && Math.abs(before.height - view.height) < 1) return;
    this.view = view;
    // 크기가 바뀌면 지금 보이는 그림부터 새 크기로 다시 건다
    const visible = this.snapshot.columns.filter((c) => c.x + c.width > this.offset);
    this.queue = [...visible.flatMap((c) => c.placed.map((p) => p.item)), ...this.queue];
    this.restart();
    this.fill();
  }

  private restart() {
    this.offset = 0;
    this.end = this.view ? gapOf(this.view) : 0;
    this.set({ columns: [] });
    this.apply();
  }

  /** 오른쪽으로 끌면 지나간 그림이 돌아온다. */
  drag(dx: number) {
    this.move(-dx);
  }

  /** 손을 놓은 뒤 미끄러지는 속도(초당 픽셀, 오른쪽이 양수) */
  fling(velocity: number) {
    this.velocity = velocity;
  }

  /** 매 프레임 부른다. speed는 흐르는 속도(초당 픽셀). 미끄러짐은 1초에 4%로 줄어든다. */
  tick(seconds: number, speed: number) {
    const dt = Math.min(seconds, 0.05);
    if (Math.abs(this.velocity) > 8) this.velocity *= 0.04 ** dt;
    else this.velocity = 0;
    this.move(speed * dt - this.velocity * dt);
  }

  private move(by: number) {
    const { columns } = this.snapshot;
    if (!this.view || !columns.length) return;
    const min = columns[0].x - gapOf(this.view);
    const max = Math.max(min, this.end - this.view.width);
    this.offset = Math.min(max, Math.max(min, this.offset + by));
    this.apply();
    if (this.end < this.offset + this.view.width * (1 + AHEAD / 2)) this.fill();
  }

  private apply() {
    if (this.track) this.track.style.transform = `translate3d(${-this.offset}px, 0, 0)`;
  }

  private recent() {
    const columns = this.snapshot.columns.slice(-3);
    return new Set(columns.flatMap((c) => c.placed.map((p) => p.item.id)));
  }

  private fill() {
    if (!this.view) return;
    const { width } = this.view;
    const columns = this.snapshot.columns.filter((c) => c.x + c.width > this.offset - width * BEHIND);
    while (this.end < this.offset + width * (1 + AHEAD)) {
      if (this.queue.length < 3 && this.all) this.queue.push(...avoidRepeat(shuffle(this.all), new Set([...this.recent(), ...this.queue.map((i) => i.id)])));
      if (this.queue.length < 3 && !this.all) this.load();
      const column = takeColumn(this.queue, this.view, this.nextKey, this.end);
      if (!column) break;
      this.nextKey++;
      this.queue.splice(0, column.placed.length);
      this.end += column.width + gapOf(this.view);
      columns.push(column);
    }
    this.set({ columns });
  }

  private async load() {
    if (this.fetching) return;
    this.fetching = true;
    const generation = this.generation;
    try {
      const res = await fetch(`/api/stream?${this.query}`);
      if (!res.ok) throw new Error(String(res.status));
      const batch: StreamBatch = await res.json();
      if (generation !== this.generation) return;
      if (batch.complete) this.all = batch.items;
      this.queue.push(...avoidRepeat(batch.items, this.recent()));
      this.set({ status: batch.items.length || this.snapshot.columns.length ? "ready" : "empty" });
      this.fetching = false;
      if (batch.items.length) this.fill();
    } catch {
      if (generation !== this.generation) return;
      this.fetching = false;
      // 이미 흐르는 그림이 있으면 그대로 두고 잠시 뒤 다시 받는다
      if (!this.snapshot.columns.length) this.set({ status: "error" });
      else setTimeout(() => { if (generation === this.generation) this.load(); }, 4000);
    }
  }

  retry() {
    this.set({ status: "loading" });
    this.load();
  }
}
