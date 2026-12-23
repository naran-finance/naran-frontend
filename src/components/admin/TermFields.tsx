import { useState } from "react";
import type { LearningTreeNode } from "../../api/types";
import { LEVELS } from "../glossary/terms";
import Icon from "../Icon";
import Segmented from "../ui/Segmented";
import Field from "./Field";
import { isPublic } from "./publish";
import type { TermForm, Words } from "./termForm";

type SetField = <Name extends keyof TermForm>(name: Name, value: TermForm[Name]) => void;

/** 용어 하나의 입력칸. 이름은 용어 사전에 나오는 이름과 맞춘다. */
export default function TermFields({ form, set, words, slug }: {
  form: TermForm;
  set: SetField;
  words: Words;
  /** 지금 고치는 용어. 새 용어면 비어 있다. */
  slug: string;
}) {
  return (
    <>
      <Field label="용어">
        <input className="field-input" value={form.term} maxLength={160} onChange={event => set("term", event.target.value)} required />
      </Field>
      <Field label="영어 이름">
        <input className="field-input" value={form.english} maxLength={240} onChange={event => set("english", event.target.value)} required />
      </Field>
      <Field label="분야">
        <select className="field-input" value={form.categoryId} onChange={event => set("categoryId", event.target.value)} required>
          {words.categories.map(category => <option key={category.id} value={category.id}>{category.name}</option>)}
        </select>
      </Field>
      <Field label="난이도" group>
        <Segmented label="난이도" options={LEVELS} value={form.level} onChange={value => set("level", value)} />
      </Field>
      <Field label="다른 이름 (선택)" help="줄임말이나 긴 이름이 따로 있으면 적어요.">
        <input className="field-input" value={form.fullName} maxLength={240} onChange={event => set("fullName", event.target.value)} />
      </Field>
      <Field label="찾을 때 쓰는 이름 (선택)" help="쉼표로 나눠 적어요. 용어 사전에 보이지는 않아요.">
        <input className="field-input" value={form.aliases} onChange={event => set("aliases", event.target.value)} />
      </Field>
      <Field label="한 줄 뜻" wide>
        <textarea className="field-input is-short" value={form.definition} maxLength={500} onChange={event => set("definition", event.target.value)} required />
      </Field>
      <Field label="쉽게 이해하기" wide>
        <textarea className="field-input" value={form.explanation} maxLength={4000} onChange={event => set("explanation", event.target.value)} required />
      </Field>
      <Field label="계산식 (선택)" wide>
        <textarea className="field-input is-short" value={form.formula} maxLength={1000} onChange={event => set("formula", event.target.value)} />
      </Field>
      <Field label="예시 (선택)" wide>
        <textarea className="field-input is-short" value={form.example} maxLength={2000} onChange={event => set("example", event.target.value)} />
      </Field>
      <Field label="주의할 점 (선택)" wide>
        <textarea className="field-input is-short" value={form.caution} maxLength={2000} onChange={event => set("caution", event.target.value)} />
      </Field>
      <RelatedTerms picked={form.related} words={words} slug={slug} onChange={value => set("related", value)} />
      <Field label="관련 개념 학습" wide>
        <select className="field-input" value={form.conceptSlug} onChange={event => set("conceptSlug", event.target.value)} required>
          <option value="">이어서 읽을 개념 고르기</option>
          <ConceptOptions roots={words.concepts} picked={form.conceptSlug} />
        </select>
      </Field>
      <Field label="출처 이름">
        <input className="field-input" value={form.sourceName} maxLength={200} onChange={event => set("sourceName", event.target.value)} required />
      </Field>
      <Field label="출처 주소">
        <input className="field-input" type="url" value={form.sourceUrl} maxLength={600} placeholder="https://" onChange={event => set("sourceUrl", event.target.value)} required />
      </Field>
    </>
  );
}

function RelatedTerms({ picked, words, slug, onChange }: { picked: string[]; words: Words; slug: string; onChange: (picked: string[]) => void }) {
  const [choice, setChoice] = useState("");
  const nameOf = (other: string) => words.terms.find(term => term.slug === other)?.term ?? other;
  const rest = words.terms.filter(term => term.slug !== slug && !picked.includes(term.slug));
  return (
    <Field label="함께 보면 좋은 용어 (선택)" wide group>
      {picked.length > 0 && (
        <ul className="ad-picks">
          {picked.map(other => (
            <li key={other}>
              {nameOf(other)}
              <button type="button" aria-label={`${nameOf(other)} 빼기`} onClick={() => onChange(picked.filter(item => item !== other))}><Icon name="close" size={16} /></button>
            </li>
          ))}
        </ul>
      )}
      <div className="ad-adder">
        <select className="field-input" aria-label="함께 보면 좋은 용어 고르기" value={choice} onChange={event => setChoice(event.target.value)}>
          <option value="">용어 고르기</option>
          {words.categories.map(category => (
            <optgroup key={category.id} label={category.name}>
              {rest.filter(term => term.categoryId === category.id).map(term => <option key={term.slug} value={term.slug}>{term.term}{!isPublic(term) && " (비공개)"}</option>)}
            </optgroup>
          ))}
        </select>
        <button type="button" className="btn btn-secondary btn-small" disabled={!choice} onClick={() => { onChange([...picked, choice]); setChoice(""); }}>더하기</button>
      </div>
    </Field>
  );
}

const flat = (nodes: LearningTreeNode[]): LearningTreeNode[] => nodes.flatMap(node => [node, ...flat(node.children)]);

/** 공개된 개념만 이을 수 있다. 이어 둔 개념이 공개에서 내려갔으면 무엇이었는지 알 수 있게 목록에 남긴다. */
function ConceptOptions({ roots, picked }: { roots: LearningTreeNode[]; picked: string }) {
  const known = flat(roots).some(node => node.slug === picked);
  return (
    <>
      {picked && !known && <option value={picked}>{picked} (지금 비공개)</option>}
      {roots.map(root => (
        <optgroup key={root.slug} label={root.title}>
          {flat([root]).map(node => <option key={node.slug} value={node.slug}>{node.level > 2 ? "\u00a0\u00a0\u00a0" : ""}{node.title}</option>)}
        </optgroup>
      ))}
    </>
  );
}
