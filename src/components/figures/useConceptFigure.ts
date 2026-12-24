import { useEffect, useState } from "react";
import type { FigureEntry } from "../../lib/figures/types.ts";

/** 그림 표는 개념 화면 묶음에 넣지 않고 따로 불러온다. 화면이 열리자마자 불러오기 시작해 본문과 함께 도착한다. */
const table = () => import("../../content/conceptFigures.ts");

/** 이 개념의 그림. 아직 모르면 undefined, 그림이 없으면 null */
export function useConceptFigure(slug: string): FigureEntry | null | undefined {
  const [found, setFound] = useState<{ slug: string; entry: FigureEntry | null } | null>(null);
  useEffect(() => {
    let alive = true;
    table().then(
      module => { if (alive) setFound({ slug, entry: module.CONCEPT_FIGURES[slug] ?? null }); },
      () => { if (alive) setFound({ slug, entry: null }); },
    );
    return () => { alive = false; };
  }, [slug]);
  return found && found.slug === slug ? found.entry : undefined;
}
