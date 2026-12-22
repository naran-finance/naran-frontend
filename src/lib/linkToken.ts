/** 메일 링크의 #token 값. 서버 기록에 남지 않도록 물음표가 아니라 # 뒤에 싣는다. */
export function readLinkToken(): string | null {
  return new URLSearchParams(window.location.hash.slice(1)).get("token");
}

/** 읽은 값이 주소와 방문 기록에 남지 않게 지운다. */
export function clearLinkToken() {
  if (window.location.hash) window.history.replaceState(window.history.state, "", window.location.pathname);
}
