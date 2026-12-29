import type { ArtworkThumb } from "./types";

/** 다시 편집하면 주소가 바뀌어 브라우저가 옛 이미지를 쓰지 않는다. */
export const imageSrc = ({ id, rev }: Pick<ArtworkThumb, "id" | "rev">, kind: "image" | "thumb") =>
  `/img/${id}/${kind}${rev ? `?v=${rev}` : ""}`;
