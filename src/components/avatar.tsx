import type { Person } from "@/lib/types";

/** 프로필 사진. 없으면 닉네임 첫 글자. 옆에 항상 이름이 있으므로 화면 낭독에서는 건너뛴다. */
export function Avatar({ person: { publicId, nickname, avatar }, className }: { person: Person; className: string }) {
  return (
    <span aria-hidden className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-accent font-semibold text-white ${className}`}>
      {avatar ? (
        // eslint-disable-next-line @next/next/no-img-element -- 입장 여부를 확인하는 주소라 이미지 최적화 서버를 거칠 수 없다
        <img src={`/avatar/${publicId}?v=${avatar}`} alt="" draggable={false} className="size-full rounded-full object-cover outline -outline-offset-1 outline-black/12" />
      ) : [...nickname][0]}
    </span>
  );
}
