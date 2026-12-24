import { lazy, Suspense } from "react";
import type { FigureEntry } from "../../lib/figures/types.ts";

const FigureView = lazy(() => import("./FigureView"));

/** 그림이 들어올 자리. 불러오는 동안에도 높이를 잡아 두어 아래 글이 밀리지 않는다. */
export default function FigureSlot({ slug, entry }: { slug: string; entry: FigureEntry | undefined }) {
  return (
    <div className="fgs" id="figure" tabIndex={-1}>
      {entry && <Suspense fallback={null}><FigureView key={slug} entry={entry} /></Suspense>}
    </div>
  );
}
