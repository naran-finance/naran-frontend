import type { StudioSavedRunDto } from "../../api/client";
import { dayLabel, dayOf } from "../../lib/day";
import LoadError from "../LoadError";
import { PageSkeleton } from "../Skeleton";

/** 저장한 전략을 다시 열거나 커뮤니티에 올린다. */
export default function SavedRuns({ runs, failed, busy, onRetry, onOpen, onShare, onRemove }: {
  runs: StudioSavedRunDto[] | null;
  failed: boolean;
  busy: boolean;
  onRetry: () => void;
  onOpen: (run: StudioSavedRunDto) => void;
  onShare: (id: string) => void;
  onRemove: (id: string) => void;
}) {
  if (failed) return <LoadError message="저장한 전략을 불러오지 못했어요." onRetry={onRetry} />;
  if (!runs) return <PageSkeleton rows={2} label="저장한 전략을 불러오는 중이에요" />;
  if (runs.length === 0) return <div className="empty"><p>아직 저장한 전략이 없어요. 계산한 뒤 이름을 붙여 저장하면 여기에서 다시 열 수 있어요.</p></div>;
  return (
    <ul className="rows bt-saved">
      {runs.map(run => (
        <li key={run.id}>
          <div>
            <h3>{run.name}</h3>
            <p>{run.symbolName}, {run.strategyLabel}, {dayLabel(dayOf(run.createdAt))} 저장</p>
          </div>
          <div className="bt-acts">
            <button type="button" className="btn btn-secondary btn-small" onClick={() => onOpen(run)}>열기</button>
            <button type="button" className="btn btn-secondary btn-small" aria-label={`${run.name} 커뮤니티에 올리기`} onClick={() => onShare(run.id)}>올리기</button>
            <button type="button" className="btn btn-secondary btn-small" aria-label={`${run.name} 삭제`} disabled={busy} onClick={() => onRemove(run.id)}>삭제</button>
          </div>
        </li>
      ))}
    </ul>
  );
}
