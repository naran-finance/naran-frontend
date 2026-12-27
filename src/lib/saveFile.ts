/** 받아 둔 자료를 파일로 저장한다. */
export function saveFile(blob: Blob, name: string): void {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  // 바로 지우면 내려받기가 끊기는 브라우저가 있다.
  window.setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
}
