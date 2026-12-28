import { useCallback, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";

/**
 * 메일 링크의 #token 값. 서버 기록에 남지 않도록 물음표가 아니라 # 뒤에 싣는다.
 * 열려 있는 화면의 주소창에 새 링크를 붙여 넣으면 화면을 다시 불러오지 않고 # 뒤만 바뀌므로, 새 값이 오면 따라간다.
 */
export function useLinkToken() {
  const { pathname, hash } = useLocation();
  const navigate = useNavigate();
  const inUrl = new URLSearchParams(hash.slice(1)).get("token");
  const [token, setToken] = useState(inUrl);
  if (inUrl && inUrl !== token) setToken(inUrl);

  /** 값이 주소와 방문 기록에 남지 않게 지운다. 라우터가 기억하는 주소에서도 지워야 값이 다른 화면으로 넘어가지 않는다. */
  const clear = useCallback(() => {
    // 화면이 뜨기 전에 다른 링크를 눌렀으면 주소는 이미 옮겨 갔다. 그때 바꿔 쓰면 눌러서 간 화면에서 도로 끌려온다.
    if (inUrl && window.location.pathname === pathname) navigate(pathname, { replace: true });
  }, [inUrl, navigate, pathname]);

  return { token, clear };
}
