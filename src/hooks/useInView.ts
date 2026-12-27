import { useEffect, useRef, useState } from "react";

/**
 * 화면에 들어온 적이 있는지 알려 준다. 한 번 true가 되면 다시 바뀌지 않는다.
 * 보일 때 불러오기, 등장 연출, 고리가 그려지는 연출에 쓴다. margin을 주면 그만큼 먼저(양수) 또는 늦게(음수) 켜진다.
 */
export function useInView<T extends Element>(margin = "0px") {
  const ref = useRef<T | null>(null);
  const [seen, setSeen] = useState(() => typeof IntersectionObserver === "undefined");

  useEffect(() => {
    const node = ref.current;
    if (!node || seen) return;
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) setSeen(true);
    }, { rootMargin: margin });
    observer.observe(node);
    return () => observer.disconnect();
  }, [margin, seen]);

  return [ref, seen] as const;
}
