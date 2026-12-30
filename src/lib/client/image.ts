const SOURCE_MAX = 3000;
/** 서버의 업로드 제한(4.3MB)보다 작게 */
const MAX_BYTES = 4_000_000;

export type Source = { canvas: HTMLCanvasElement; blob: Blob; url: string };

function decode(blob: Blob): Promise<HTMLImageElement> {
  const url = URL.createObjectURL(blob);
  const img = new Image();
  img.src = url;
  // <img>는 촬영 방향 정보를 적용한 상태로 그려진다
  return img.decode().then(() => img).finally(() => URL.revokeObjectURL(url));
}

async function isHeic(file: Blob) {
  const head = new TextDecoder("latin1").decode(await file.slice(4, 32).arrayBuffer());
  return head.startsWith("ftyp") && /heic|heix|hevc|heim|heis|mif1|msf1/.test(head);
}

function draw(img: CanvasImageSource, width: number, height: number) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff"; // 투명한 PNG가 JPEG에서 검게 변하지 않게
  ctx.fillRect(0, 0, width, height);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(img, 0, 0, width, height);
  return canvas;
}

export function resize(canvas: HTMLCanvasElement, maxSide: number) {
  const scale = Math.min(1, maxSide / Math.max(canvas.width, canvas.height));
  return draw(canvas, Math.max(1, Math.round(canvas.width * scale)), Math.max(1, Math.round(canvas.height * scale)));
}

export async function encode(canvas: HTMLCanvasElement, maxBytes = MAX_BYTES): Promise<Blob> {
  for (const quality of [0.9, 0.8, 0.65, 0.5, 0.3]) {
    const blob = await new Promise<Blob | null>((done) => canvas.toBlob(done, "image/jpeg", quality));
    if (!blob) break;
    if (blob.size <= maxBytes) return blob;
  }
  throw new Error("이미지를 저장할 수 있는 크기로 줄이지 못했어요.");
}

/** 사진을 읽어 다시 그린다. 이 과정에서 촬영 위치를 포함한 사진 정보가 모두 빠진다. */
export async function loadSource(file: Blob): Promise<Source> {
  let img: HTMLImageElement;
  try {
    img = await decode(file);
  } catch {
    if (!(await isHeic(file))) throw new Error("열 수 없는 파일이에요. JPG, PNG, WebP, HEIC 사진을 골라 주세요.");
    // 변환기가 커서 HEIC를 직접 못 여는 브라우저에서만 불러온다
    const { heicTo } = await import("heic-to");
    img = await decode(await heicTo({ blob: file, type: "image/jpeg", quality: 0.95 }));
  }
  const scale = Math.min(1, SOURCE_MAX / Math.max(img.naturalWidth, img.naturalHeight));
  const canvas = draw(img, Math.round(img.naturalWidth * scale), Math.round(img.naturalHeight * scale));
  if (Math.min(canvas.width, canvas.height) < 50) throw new Error("사진이 너무 작아요.");
  const blob = await encode(canvas);
  return { canvas, blob, url: URL.createObjectURL(blob) };
}
