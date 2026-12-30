import { imageSrc } from "@/lib/image-src";
import type { ArtworkThumb } from "@/lib/types";

/** 테두리는 이미지에 굽지 않고 폭 대비 %로 그린다. 크기가 달라도 같은 비율로 보인다. */
export function ArtImage({ artwork, kind, crop, eager, clear, className = "" }: {
  artwork: ArtworkThumb; kind: "image" | "thumb"; /** 목록용 5:7로 자른다 */ crop?: boolean;
  /** 화면 밖이라도 바로 받는다 */ eager?: boolean; /** 받는 동안 바탕을 비워 뒤가 보이게 한다 */ clear?: boolean; className?: string;
}) {
  const { border, imgWidth, imgHeight } = artwork;
  return (
    <span className={`@container block overflow-hidden rounded-xs ${className}`} style={{ aspectRatio: crop ? 5 / 7 : imgWidth / imgHeight }}>
      <span className={`block size-full ${clear ? "" : "bg-fill"}`} style={border.width ? { padding: `max(1px, ${border.width}cqw)`, background: border.color } : undefined}>
        {/* eslint-disable-next-line @next/next/no-img-element -- 권한을 확인하는 주소라 이미지 최적화 서버를 거칠 수 없다 */}
        <img
          src={imageSrc(artwork, kind)} alt={artwork.title || "제목 없는 그림"} width={imgWidth} height={imgHeight}
          loading={kind === "thumb" && !eager ? "lazy" : "eager"} decoding="async" draggable={false}
          className="size-full object-cover"
        />
      </span>
    </span>
  );
}
