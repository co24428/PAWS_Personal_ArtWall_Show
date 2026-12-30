import "server-only";

const error = (message: string, status: number) => Response.json({ error: message }, { status });

/** 요청 본문의 JPEG를 읽는다. 너무 크거나 JPEG가 아니면 그대로 돌려줄 오류 응답을 준다. */
export async function readJpeg(request: Request, maxBytes: number): Promise<Uint8Array<ArrayBuffer> | Response> {
  if (Number(request.headers.get("content-length")) > maxBytes) return error("파일이 너무 커요.", 413);
  const data = new Uint8Array(await request.arrayBuffer());
  if (data.byteLength > maxBytes) return error("파일이 너무 커요.", 413);
  if (data[0] !== 0xff || data[1] !== 0xd8 || data[2] !== 0xff) return error("JPEG 이미지가 아니에요.", 415);
  return data;
}
