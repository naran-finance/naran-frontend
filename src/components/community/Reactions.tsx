import { DoranEmoticon, DoranStickerPicker, getDoranEmoticonMeta } from "../DoranEmoticon";
import type { ReactionState } from "./useReactions";

/** 반응을 고르는 창을 여닫는 단추. 로그인하지 않았으면 나오지 않는다. 댓글과 대화에는 작게(small) 놓는다. */
export function ReactionButton({ state, small }: { state: ReactionState; small?: boolean }) {
  if (!state.canReact) return null;
  return (
    <button type="button" className={small ? "cm-quiet" : "btn btn-secondary btn-small"} aria-expanded={state.picking} onClick={() => state.setPicking(!state.picking)}>
      {small ? "반응" : "반응 남기기"}
    </button>
  );
}

/** 지금까지 달린 반응과 수. 내가 남긴 반응은 테두리가 진하고, 다시 누르면 빠진다. */
export function ReactionList({ state }: { state: ReactionState }) {
  const { shown, canReact, picking, toggle, busy, error } = state;
  if (shown.length === 0 && !picking && !error) return null;
  return (
    <div className="cm-reactions">
      {shown.map(item => {
        const name = `${getDoranEmoticonMeta(item.code)?.label ?? "반응"} ${item.count}개`;
        const face = <><DoranEmoticon code={item.code} size={22} />{item.count}</>;
        return canReact
          ? <button key={item.code} type="button" className="cm-reaction" aria-label={name} aria-pressed={item.mine} disabled={busy} onClick={() => toggle(item.code)}>{face}</button>
          : <span key={item.code} className="cm-reaction">{face}</span>;
      })}
      {picking && <DoranStickerPicker selected={null} allowClear={false} onSelect={code => { if (code) toggle(code); }} />}
      {error && <p className="error-text" role="alert">{error}</p>}
    </div>
  );
}
