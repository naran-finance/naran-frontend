import { useState, type FormEvent } from "react";
import { api } from "../../api/client";
import type { AdminGlossaryTerm } from "../../api/types";
import { useAction } from "../../hooks/useAction";
import Notice from "../ui/Notice";
import Field from "./Field";
import LeaveGuard from "../ui/LeaveGuard";
import TermFields from "./TermFields";
import { BLANK_TERM, termContent, type Words } from "./termForm";

/** 새 용어. 비공개로 만들어지고, 게시해야 용어 사전에 나온다. */
export default function NewTerm({ words, onMade }: { words: Words; onMade: (term: AdminGlossaryTerm) => void }) {
  const [blank] = useState(() => ({ ...BLANK_TERM, categoryId: words.categories[0]?.id ?? "" }));
  const [form, setForm] = useState(blank);
  const [slug, setSlug] = useState("");
  const { busy, error, run } = useAction();
  const dirty = slug !== "" || JSON.stringify(form) !== JSON.stringify(blank);

  const make = (event: FormEvent) => {
    event.preventDefault();
    void run(async () => onMade(await api.createAdminGlossaryTerm(slug, termContent(form))));
  };

  return (
    <article>
      <header className="ad-head"><h2>새 용어</h2></header>
      <form onSubmit={make} aria-busy={busy}>
        <fieldset className="ad-form" disabled={busy}>
          <Field label="주소 이름" help="영어 소문자, 숫자, 붙임표(-)로 적어요. 만든 뒤에는 바꿀 수 없어요." wide>
            <input
              className="field-input"
              value={slug}
              maxLength={120}
              pattern="[a-z0-9]+(-[a-z0-9]+)*"
              title="영어 소문자, 숫자, 붙임표(-)"
              placeholder="예: earnings-yield"
              onChange={event => setSlug(event.target.value.trim().toLowerCase())}
              required
            />
          </Field>
          <TermFields form={form} set={(name, value) => setForm(before => ({ ...before, [name]: value }))} words={words} slug={slug} />
        </fieldset>
        <div className="ad-bar">
          {error && <Notice tone="danger">{error}</Notice>}
          <p>비공개로 만들어요. 내용을 확인한 뒤 게시하면 용어 사전에 나와요.</p>
          <div className="ad-actions">
            <button type="submit" className="btn btn-primary btn-small" disabled={busy}>{busy ? "만드는 중…" : "비공개로 만들기"}</button>
          </div>
        </div>
      </form>
      <LeaveGuard when={dirty && !busy} />
    </article>
  );
}
