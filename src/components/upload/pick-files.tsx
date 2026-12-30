"use client";

/** 촬영하거나 앨범에서 고르는 두 버튼 */
export function PickFiles({ onPick, disabled }: { onPick: (files: File[]) => void; disabled?: boolean }) {
  const tile = "press flex h-28 cursor-pointer flex-col items-center justify-center gap-2.5 rounded-3xl bg-fill font-semibold peer-focus-visible:outline-3 peer-focus-visible:outline-[#6fa593]";
  const icon = { viewBox: "0 0 32 28", className: "h-7 w-8 text-accent", fill: "none", stroke: "currentColor", strokeWidth: 2.2, strokeLinejoin: "round", strokeLinecap: "round", "aria-hidden": true } as const;
  const input = (id: string, capture?: "environment") => (
    <input
      id={id} type="file" accept="image/*,.heic,.heif" capture={capture} multiple={!capture} className="peer sr-only" disabled={disabled}
      onChange={(e) => { onPick([...(e.target.files ?? [])]); e.target.value = ""; }}
    />
  );
  return (
    <div className="grid grid-cols-2 gap-3">
      <div>{input("camera", "environment")}<label htmlFor="camera" className={tile}><svg {...icon}><path d="M3 8.5A2.5 2.5 0 0 1 5.5 6H9l2.2-3h9.6L23 6h3.5A2.5 2.5 0 0 1 29 8.5v14a2.5 2.5 0 0 1-2.5 2.5h-21A2.5 2.5 0 0 1 3 22.5z" /><circle cx="16" cy="15" r="5" /></svg>촬영하기</label></div>
      <div>{input("album")}<label htmlFor="album" className={tile}><svg {...icon}><rect x="3" y="3" width="26" height="22" rx="4" /><circle cx="10.5" cy="10" r="2.4" /><path d="M4 21l7-6 5 4 6-7 7 7" /></svg>사진 고르기</label></div>
    </div>
  );
}

export const PICK_HINT = "비스듬히 찍어도 반듯하게 펴 드려요. 여러 장을 고르면 한 장씩 이어서 편집해요.";
