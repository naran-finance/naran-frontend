import type { AdminRevision } from "../../api/types";
import { useLoad } from "../../hooks/useLoad";
import Loaded from "./Loaded";
import { stampLabel } from "./text";

const ACTIONS: Record<AdminRevision["action"], string> = { CREATED: "만듦", PUBLISHED: "게시", UNPUBLISHED: "공개 내림" };

/** 누가 언제 게시하고 내렸는지. stamp가 바뀌면(게시하거나 내리면) 다시 읽는다. */
export default function RevisionList({ stamp, load }: { stamp: string; load: () => Promise<{ items: AdminRevision[] }> }) {
  const revisions = useLoad(stamp, load);
  return (
    <section className="ad-history" aria-labelledby="ad-history-title">
      <h3 id="ad-history-title">게시 이력</h3>
      <Loaded from={revisions} what="게시 이력을" rows={2}>
        {({ items }) => items.length === 0
          ? <p className="ad-note">아직 이 화면에서 게시하거나 내린 적이 없어요.</p>
          : (
            <ul>
              {items.map(item => (
                <li key={item.id}>
                  <strong>{ACTIONS[item.action]}</strong>
                  <span>{stampLabel(item.createdAt)}</span>
                  <span className="break-anywhere">{item.editorEmail}</span>
                </li>
              ))}
            </ul>
          )}
      </Loaded>
    </section>
  );
}
