/** 탭 바의 올리기 시트에서 고른 사진을 편집 화면으로 넘긴다. 한 번 꺼내면 비워진다. */
let pending: File[] = [];

export function setPendingFiles(files: File[]) {
  pending = files;
}

export function takePendingFiles() {
  const files = pending;
  pending = [];
  return files;
}
