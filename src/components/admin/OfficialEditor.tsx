import { useState, type FormEvent, type ReactNode } from "react";
import type { PostCategory } from "../../api/client";
import { officialApi, type OfficialDraft, type OfficialPost } from "../../api/communityOfficial";
import { useAction } from "../../hooks/useAction";
import { draftOf, sameDraft } from "../../lib/officialPosts";
import { CATEGORIES } from "../community/community";
import LeaveGuard from "../ui/LeaveGuard";
import Notice from "../ui/Notice";
import Field from "./Field";
import { count } from "./text";

const TITLE_MAX = 160;
const BODY_MAX = 4000;
const BLANK: OfficialDraft = { category: "FREE", title: "", body: "" };

/** 운영팀 글 하나를 쓰거나 고친다. 초안이 따로 없어 저장하면 커뮤니티에 바로 보인다. */
export default function OfficialEditor({ post, tools, onSaved }: {
  /** 비우면 새 글 */
  post?: OfficialPost;
  tools?: ReactNode;
  onSaved: (post: OfficialPost) => void;
}) {
  const [draft, setDraft] = useState<OfficialDraft>(post ? draftOf(post) : BLANK);
  const { busy, error, setError, run } = useAction();
  const dirty = !sameDraft(draft, post ? draftOf(post) : BLANK);
  const set = (change: Partial<OfficialDraft>) => setDraft(before => ({ ...before, ...change }));

  const save = (event: FormEvent) => {
    event.preventDefault();
    const ready = { ...draft, title: draft.title.trim(), body: draft.body.trim() };
    if (!ready.title || !ready.body) {
      setError(ready.title ? "내용을 적어 주세요." : "제목을 적어 주세요.");
      return;
    }
    void run(async () => {
      const saved = post ? await officialApi.edit(post.id, ready) : await officialApi.write(ready);
      setDraft(draftOf(saved));
      onSaved(saved);
    });
  };

  return (
    <article>
      <header className="ad-head"><h2>{post ? post.title : "새 운영팀 글"}</h2></header>
      {tools}
      <form onSubmit={save} aria-busy={busy}>
        <fieldset className="ad-form" disabled={busy}>
          <Field label="분류">
            <select className="field-input" value={draft.category} onChange={event => set({ category: event.target.value as PostCategory })}>
              {CATEGORIES.map(item => <option key={item.value} value={item.value}>{item.label}</option>)}
            </select>
          </Field>
          <Field label="제목" wide>
            <input className="field-input" value={draft.title} maxLength={TITLE_MAX} onChange={event => set({ title: event.target.value })} />
          </Field>
          <Field label="내용" help={`${count(draft.body.length)} / ${count(BODY_MAX, "자")}. 줄바꿈은 그대로 보여요.`} wide>
            <textarea className="field-input" rows={14} value={draft.body} maxLength={BODY_MAX} onChange={event => set({ body: event.target.value })} />
          </Field>
        </fieldset>
        <div className="ad-bar">
          {error && <Notice tone="danger">{error}</Notice>}
          <p>{!post ? "나란 운영팀 이름으로 올라가고 커뮤니티에 바로 보여요." : post.hidden ? "내린 글이라 고쳐도 커뮤니티에 보이지 않아요." : "저장하면 커뮤니티에 바로 보여요."}</p>
          <div className="ad-actions">
            <button type="submit" className="btn btn-primary btn-small" disabled={busy || !dirty}>{busy ? "저장하는 중" : post ? "고친 내용 저장" : "글 올리기"}</button>
          </div>
        </div>
      </form>
      <LeaveGuard when={dirty && !busy} />
    </article>
  );
}
