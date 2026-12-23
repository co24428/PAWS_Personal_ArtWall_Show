export const CODE_MIN = 6;
export const CODE_MAX = 64;

export const field = (form: FormData, name: string) => {
  const value = form.get(name);
  return typeof value === "string" ? value.normalize("NFC").trim() : "";
};

// DB의 char_length와 같은 기준(코드포인트)으로 센다. 이모지는 1글자.
const length = (text: string) => [...text].length;

export function codeError(code: string) {
  if (length(code) < CODE_MIN) return `코드는 ${CODE_MIN}자 이상이어야 해요.`;
  if (length(code) > CODE_MAX) return `코드는 ${CODE_MAX}자까지 쓸 수 있어요.`;
}

export function publicIdError(id: string) {
  if (!/^[a-z0-9_]{3,20}$/.test(id)) return "영문 소문자, 숫자, 밑줄로 3~20자를 입력해 주세요.";
}

export function nicknameError(name: string) {
  if (length(name) < 1 || length(name) > 20) return "닉네임은 1~20자로 입력해 주세요.";
}

export function bioError(bio: string) {
  if (length(bio) > 150) return "소개는 150자까지 쓸 수 있어요.";
}

/** http(s) 주소만 허용한다. 프로토콜이 없으면 https를 붙인다. */
export function parseLink(input: string): { link: string } | { error: string } {
  if (!input) return { link: "" };
  const error = "올바른 링크 주소를 입력해 주세요.";
  const candidate = /^[a-z][a-z0-9+.-]*:\/\//i.test(input) ? input : `https://${input}`;
  try {
    const url = new URL(candidate);
    if (!["http:", "https:"].includes(url.protocol) || !url.hostname.includes(".")) return { error };
    if (url.href.length > 200) return { error: "링크가 너무 길어요." };
    return { link: url.href };
  } catch {
    return { error };
  }
}
