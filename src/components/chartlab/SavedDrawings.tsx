import { useId, useState } from "react";
import { api, type ChartLabSavedDto } from "../../api/client";
import { useAction } from "../../hooks/useAction";
import { useLoad } from "../../hooks/useLoad";
import { dayLabel, dayOf } from "../../lib/day";
import LoadError from "../LoadError";
import { PageSkeleton } from "../Skeleton";
import { frameLabel } from "./drawings";

/** 지금 작도를 저장하고, 저장해 둔 것을 다시 연다. */
export default function SavedDrawings({ userId, usualName, ready, onSave, onShare, onOpen, onDone }: {
  userId: string;
  /** 이름을 비워 두었을 때 쓰는 이름 */
  usualName: string;
  /** 저장할 선이 있는지 */
  ready: boolean;
  onSave: (name: string) => Promise<unknown>;
  onShare: () => void;
  onOpen: (item: ChartLabSavedDto) => void;
  onDone: (message: string) => void;
}) {
  const id = useId();
  const saved = useLoad(`chart-saved:${userId}`, api.getChartLabSaved);
  const [name, setName] = useState("");
  const { busy, error, run } = useAction();

  async function save() {
    if (!(await run(() => onSave(name.trim() || usualName)))) return;
    setName("");
    saved.reload();
    onDone("작도를 저장했어요.");
  }

  async function remove(item: ChartLabSavedDto) {
    if (!(await run(() => api.deleteChartLabSaved(item.id)))) return;
    saved.reload();
    onDone("저장한 작도를 지웠어요.");
  }

  return (
    <section className="section">
      <div className="section-head">
        <h2>저장한 작도</h2>
        <p>{ready ? "지금 차트에 그은 선을 저장해 두고 나중에 다시 열 수 있어요. 30개까지 저장돼요." : "선을 하나 이상 그으면 저장하고 나눌 수 있어요. 30개까지 저장돼요."}</p>
      </div>
      <form className="toolbar cl-save" onSubmit={event => { event.preventDefault(); void save(); }}>
        <label className="sr-only" htmlFor={id}>저장할 이름</label>
        <input id={id} className="field-input" maxLength={100} placeholder={usualName} value={name} onChange={event => setName(event.target.value)} />
        <button type="submit" className="btn btn-secondary btn-small" disabled={!ready || busy}>저장하기</button>
        <button type="button" className="btn btn-secondary btn-small" disabled={!ready} onClick={onShare}>커뮤니티에 올리기</button>
      </form>
      {error && <p className="error-text" role="alert">{error}</p>}
      {saved.failed ? <LoadError message="저장한 작도를 불러오지 못했어요." onRetry={saved.reload} />
        : !saved.data ? <PageSkeleton rows={2} label="저장한 작도를 불러오는 중이에요" />
        : saved.data.items.length > 0 && (
          <ul className="rows">
            {saved.data.items.map(item => (
              <li key={item.id}>
                <div>
                  <h3>{item.name}</h3>
                  <p>{item.symbolName}, {frameLabel(item.timeframe)}, {dayLabel(dayOf(item.createdAt))} 저장</p>
                </div>
                <div className="cl-acts">
                  <button type="button" className="btn btn-secondary btn-small" onClick={() => onOpen(item)}>열기</button>
                  <button type="button" className="btn btn-secondary btn-small" disabled={busy} aria-label={`${item.name} 삭제`} onClick={() => void remove(item)}>삭제</button>
                </div>
              </li>
            ))}
          </ul>
        )}
    </section>
  );
}
