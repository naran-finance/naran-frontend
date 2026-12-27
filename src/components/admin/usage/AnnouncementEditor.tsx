import { useState, type FormEvent } from "react";
import { announcementsApi, type Announcement, type AnnouncementLevel } from "../../../api/announcements";
import { useAction } from "../../../hooks/useAction";
import { BODY_MAX, LINK_MAX, NEW_FORM, TITLE_MAX, checkForm, toDraft, toForm, type AnnouncementForm } from "../../../lib/announcementForm";
import { ANNOUNCEMENT_LEVELS } from "../../../lib/announcements";
import AnnouncementStrip from "../../shell/AnnouncementStrip";
import LeaveGuard from "../../ui/LeaveGuard";
import Notice from "../../ui/Notice";
import Segmented from "../../ui/Segmented";
import Field from "../Field";
import { count } from "../text";

const LEVELS = (Object.keys(ANNOUNCEMENT_LEVELS) as AnnouncementLevel[]).map(value => ({ value, label: ANNOUNCEMENT_LEVELS[value].label }));

const FIELDS = Object.keys(NEW_FORM) as (keyof AnnouncementForm)[];

/**
 * 공지 하나를 쓰거나 고치는 양식. 적는 대로 아래 미리 보기가 띠와 같은 모양으로 바뀐다.
 * 쓰던 내용(draft)은 위에서 들고 있어 다른 탭을 보고 와도 남는다.
 */
export default function AnnouncementEditor({ item, draft, onDraft, onSaved }: {
  /** 고칠 공지. 새 공지면 null */
  item: Announcement | null;
  draft: AnnouncementForm | undefined;
  /** 처음 값으로 돌아가면 undefined를 준다. */
  onDraft: (draft: AnnouncementForm | undefined) => void;
  onSaved: (message: string) => void;
}) {
  const [start] = useState<AnnouncementForm>(() => (item ? toForm(item) : NEW_FORM));
  /** 저장을 한 번 눌러 본 뒤부터 고칠 곳을 알린다. */
  const [tried, setTried] = useState(false);
  const { busy, error, run } = useAction();
  const form = draft ?? start;
  const dirty = draft !== undefined;
  const set = <Name extends keyof AnnouncementForm>(name: Name, value: AnnouncementForm[Name]) => {
    const next = { ...form, [name]: value };
    onDraft(FIELDS.some(field => next[field] !== start[field]) ? next : undefined);
  };

  const sending = toDraft(form);
  const errors = checkForm(form);
  const wrong = tried ? errors : {};

  const save = (event: FormEvent) => {
    event.preventDefault();
    setTried(true);
    if (Object.keys(errors).length > 0) return;
    void run(() => (item ? announcementsApi.update(item.id, sending) : announcementsApi.create(sending))).then(ok => {
      if (!ok) return;
      onDraft(undefined);
      onSaved(item ? "공지를 고쳤어요." : "공지를 올렸어요.");
    });
  };

  return (
    <article className="us-editor">
      <header className="ad-head"><h2>{item ? "공지 고치기" : "새 공지"}</h2></header>
      <form onSubmit={save} aria-busy={busy} noValidate>
        <fieldset className="ad-form" disabled={busy}>
          <Field label="제목" help={`${count(sending.title.length, "자")} / ${count(TITLE_MAX, "자")}. 띠에는 제목이 먼저 보여요.`} wide>
            <input className="field-input" value={form.title} maxLength={TITLE_MAX} aria-invalid={wrong.title ? true : undefined} onChange={event => set("title", event.target.value)} />
            {wrong.title && <span className="error-text" role="alert">{wrong.title}</span>}
          </Field>
          <Field label="내용 (선택)" help={`${count(sending.body.length, "자")} / ${count(BODY_MAX, "자")}. 띠에서 자세히를 누르면 펼쳐져요. 적은 글자 그대로 보여요.`} wide>
            <textarea className="field-input" value={form.body} maxLength={BODY_MAX} aria-invalid={wrong.body ? true : undefined} onChange={event => set("body", event.target.value)} />
            {wrong.body && <span className="error-text" role="alert">{wrong.body}</span>}
          </Field>
          <Field label="종류" help="긴급은 띠가 어두운 바탕으로 바뀌고, 화면을 읽는 중에도 바로 올라와요." group>
            <Segmented label="종류" options={LEVELS} value={form.level} onChange={value => set("level", value)} />
          </Field>
          <Field label="눌렀을 때 갈 곳 (선택)" help="서비스 안의 주소만 돼요. 예: /today">
            <input className="field-input" value={form.linkTo} maxLength={LINK_MAX} placeholder="/today" inputMode="url" aria-invalid={wrong.linkTo ? true : undefined} onChange={event => set("linkTo", event.target.value)} />
            {wrong.linkTo && <span className="error-text" role="alert">{wrong.linkTo}</span>}
          </Field>
          <Field label="보이기 시작하는 때 (선택)" help="한국 시간이에요. 비우면 올리자마자 보여요.">
            <input className="field-input" type="datetime-local" value={form.startsAt} onChange={event => set("startsAt", event.target.value)} />
          </Field>
          <Field label="끝나는 때 (선택)" help="한국 시간이에요. 비우면 내릴 때까지 보여요.">
            <input className="field-input" type="datetime-local" value={form.endsAt} aria-invalid={wrong.endsAt ? true : undefined} onChange={event => set("endsAt", event.target.value)} />
            {wrong.endsAt && <span className="error-text" role="alert">{wrong.endsAt}</span>}
          </Field>
          <div className="is-wide">
            <label className="us-check">
              <input type="checkbox" checked={form.pinned} onChange={event => set("pinned", event.target.checked)} />
              모든 화면 맨 위 띠에 올리기
            </label>
            <span className="ad-note">띠에 올리지 않은 공지는 저장만 되고, 지금은 방문자 화면에 나오지 않아요.</span>
          </div>
        </fieldset>

        <div className="us-preview">
          <h3>미리 보기</h3>
          {sending.title
            ? <AnnouncementStrip item={sending} />
            : <p className="ad-note">제목을 적으면 띠가 어떻게 보일지 여기에 나와요.</p>}
          {sending.title && !form.pinned && <p className="ad-note">띠에 올리기를 켜야 이렇게 보여요.</p>}
        </div>

        <div className="ad-bar">
          {error && <Notice tone="danger">{error}</Notice>}
          <p role="status">{busy ? "저장하는 중이에요." : item ? "저장하면 바로 바뀌어요." : "올리면 정한 때부터 방문자에게 보여요."}</p>
          <div className="ad-actions">
            <button type="submit" className="btn btn-primary btn-small" disabled={busy || (item !== null && !dirty)}>{item ? "고친 내용 저장" : "공지 올리기"}</button>
          </div>
        </div>
      </form>
      <LeaveGuard when={dirty && !busy} keptOnPage />
    </article>
  );
}
