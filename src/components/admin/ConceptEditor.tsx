import type { FormEvent } from "react";
import { api } from "../../api/client";
import type { AdminConcept } from "../../api/types";
import ConceptFields, { type ConceptChoices } from "./ConceptFields";
import { conceptContent, conceptForm, problemIn } from "./conceptForm";
import EditorBar from "./EditorBar";
import EditorHead from "./EditorHead";
import LeaveGuard from "../ui/LeaveGuard";
import QuizFields from "./QuizFields";
import RevisionList from "./RevisionList";
import { useEditor } from "./useEditor";

/** 개념 하나와 딸린 확인 문제를 고친다. 공개 중인 개념도 게시하기 전에는 개념 학습이 바뀌지 않는다. */
export default function ConceptEditor({ given, choices, onChanged }: { given: AdminConcept; choices: ConceptChoices; onChanged: () => void }) {
  const { item, form, dirty, busy, error, done, setError, set, change, act } = useEditor(given, conceptForm, onChanged);
  const { slug } = item;

  const save = (event: FormEvent) => {
    event.preventDefault();
    const problem = problemIn(form);
    if (problem) setError(problem);
    else act(() => api.saveAdminConcept(slug, conceptContent(form)), "초안을 저장했어요. 게시하면 개념 학습에 나와요.");
  };
  const discard = async () => {
    await api.discardAdminConceptDraft(slug);
    return api.getAdminConcept(slug);
  };

  return (
    <article>
      <EditorHead title={item.content.title} item={item} place="개념 학습" to={`/learn?concept=${encodeURIComponent(slug)}`} />
      <form onSubmit={save} aria-busy={busy}>
        <fieldset className="ad-form" disabled={busy}>
          <ConceptFields form={form} set={set} change={change} choices={choices} slug={slug} />
          <QuizFields slug={slug} quiz={form.quiz} onChange={update => change(before => ({ ...before, quiz: update(before.quiz) }))} />
        </fieldset>
        <EditorBar
          item={item}
          place="개념 학습"
          dirty={dirty}
          busy={busy}
          done={done}
          error={error}
          onPublish={() => act(() => api.publishAdminConcept(slug), "게시했어요. 개념 학습과 확인 문제에 바로 나와요.")}
          onUnpublish={() => act(() => api.unpublishAdminConcept(slug), "공개를 내렸어요. 개념 학습과 추천에서 사라졌어요.")}
          onDiscard={() => act(discard, "초안을 버리고 이전 내용으로 되돌렸어요.")}
        />
      </form>
      <RevisionList stamp={`${slug}:${item.contentVersion}:${item.status}`} load={() => api.getAdminConceptRevisions(slug)} />
      <LeaveGuard when={dirty && !busy} />
    </article>
  );
}
