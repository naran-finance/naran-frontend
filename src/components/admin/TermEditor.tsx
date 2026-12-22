import type { FormEvent } from "react";
import { api } from "../../api/client";
import type { AdminGlossaryTerm } from "../../api/types";
import EditorBar from "./EditorBar";
import EditorHead from "./EditorHead";
import LeaveGuard from "../ui/LeaveGuard";
import RevisionList from "./RevisionList";
import TermFields from "./TermFields";
import { termContent, termForm, type Words } from "./termForm";
import { useEditor } from "./useEditor";

/** 용어 하나를 고친다. 공개 중인 용어도 게시하기 전에는 용어 사전이 바뀌지 않는다. */
export default function TermEditor({ given, words, onChanged }: { given: AdminGlossaryTerm; words: Words; onChanged: (term: AdminGlossaryTerm) => void }) {
  const { item, form, dirty, busy, error, done, set, act } = useEditor(given, termForm, onChanged);
  const { slug } = item;

  const save = (event: FormEvent) => {
    event.preventDefault();
    act(() => api.saveAdminGlossaryTerm(slug, termContent(form)), "초안을 저장했어요. 게시하면 용어 사전과 검색에 나와요.");
  };
  const discard = async () => {
    await api.discardAdminGlossaryDraft(slug);
    return api.getAdminGlossaryTerm(slug);
  };

  return (
    <article>
      <EditorHead title={item.term} item={item} place="용어 사전" to={`/glossary/${encodeURIComponent(slug)}`} />
      <form onSubmit={save} aria-busy={busy}>
        <fieldset className="ad-form" disabled={busy}>
          <TermFields form={form} set={set} words={words} slug={slug} />
        </fieldset>
        <EditorBar
          item={item}
          place="용어 사전"
          dirty={dirty}
          busy={busy}
          done={done}
          error={error}
          onPublish={() => act(() => api.publishAdminGlossaryTerm(slug), "게시했어요. 용어 사전과 검색에 바로 나와요.")}
          onUnpublish={() => act(() => api.unpublishAdminGlossaryTerm(slug), "공개를 내렸어요. 용어 사전과 검색에서 사라졌어요.")}
          onDiscard={() => act(discard, "초안을 버리고 이전 내용으로 되돌렸어요.")}
        />
      </form>
      <RevisionList stamp={`${slug}:${item.contentVersion}:${item.status}`} load={() => api.getAdminGlossaryRevisions(slug)} />
      <LeaveGuard when={dirty && !busy} />
    </article>
  );
}
