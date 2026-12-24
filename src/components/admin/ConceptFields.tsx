import type { AdminConceptSummary, SimulationScenario } from "../../api/types";
import { diagramChoices } from "../../content/conceptDiagrams";
import ConceptDiagram from "../ConceptDiagram";
import Segmented from "../ui/Segmented";
import { LEVELS, type ConceptForm } from "./conceptForm";
import Field from "./Field";
import type { Source } from "./Loaded";
import { isPublic } from "./publish";

/** 개념을 고칠 때 이름으로 고르게 하는 자료 */
export interface ConceptChoices {
  concepts: AdminConceptSummary[];
  scenarios: Source<SimulationScenario[]>;
}

/** 개념 본문의 입력칸. 이름은 개념 학습에 나오는 이름과 맞춘다. */
export default function ConceptFields({ form, set, change, choices, slug }: {
  form: ConceptForm;
  set: <Name extends keyof ConceptForm>(name: Name, value: ConceptForm[Name]) => void;
  change: (update: (before: ConceptForm) => ConceptForm) => void;
  choices: ConceptChoices;
  slug: string;
}) {
  const { concepts, scenarios } = choices;
  const parentsOf = (level: number) => concepts.filter(item => item.level === level - 1 && item.slug !== slug);
  const parents = parentsOf(form.level);
  // 전에 적어 둔 이름이 그릴 수 있는 그림이 아니어도 고르기 전까지는 그대로 둔다.
  const unknownDiagram = form.diagramKey !== "" && !diagramChoices.some(item => item.key === form.diagramKey);

  return (
    <>
      <Field label="제목" wide>
        <input className="field-input" value={form.title} maxLength={160} onChange={event => set("title", event.target.value)} required />
      </Field>
      <Field label="한 줄 뜻" help="제목 바로 아래에 나와요." wide>
        <textarea className="field-input is-short" value={form.oneLiner} maxLength={500} onChange={event => set("oneLiner", event.target.value)} required />
      </Field>
      <Field label="요약" help="학습 과정과 찾기 결과에 나와요." wide>
        <textarea className="field-input is-short" value={form.summary} maxLength={300} onChange={event => set("summary", event.target.value)} required />
      </Field>
      <Field label="레벨" group>
        <Segmented
          label="레벨"
          options={LEVELS}
          value={String(form.level)}
          onChange={value => change(before => {
            const level = Number(value);
            return { ...before, level, parent: parentsOf(level).some(item => item.slug === before.parent) ? before.parent : "" };
          })}
        />
      </Field>
      <Field label="상위 개념">
        <select className="field-input" value={form.parent} disabled={form.level === 1} onChange={event => set("parent", event.target.value)} required={form.level > 1}>
          <option value="">{form.level === 1 ? "맨 위라서 없음" : "상위 개념 고르기"}</option>
          {form.parent && !parents.some(item => item.slug === form.parent) && <option value={form.parent}>{form.parent}</option>}
          {parents.map(item => <option key={item.slug} value={item.slug}>{item.title}{!isPublic(item) && " (비공개)"}</option>)}
        </select>
      </Field>
      <Field label="나오는 순서" help="같은 상위 개념 안에서 작은 수부터 나와요.">
        <input className="field-input" type="number" min={0} max={999} value={form.order} onChange={event => set("order", event.target.value)} required />
      </Field>
      <Field label="숫자로 실험" help={scenarios.failed ? "실험 목록을 불러오지 못해 지금 이은 것만 보여요." : undefined}>
        <select className="field-input" value={form.simulationId} onChange={event => set("simulationId", event.target.value)}>
          <option value="">잇지 않음</option>
          {form.simulationId && !scenarios.data?.some(item => item.id === form.simulationId) && <option value={form.simulationId}>{form.simulationId}</option>}
          {scenarios.data?.map(item => <option key={item.id} value={item.id}>{item.title}</option>)}
        </select>
      </Field>
      <Field label="설명" help="빈 줄을 넣으면 문단이 나뉘어요. 8문단까지 적을 수 있어요." wide>
        <textarea className="field-input" value={form.explanation} onChange={event => set("explanation", event.target.value)} required />
      </Field>
      <Field label="기억할 점" help="한 줄에 하나씩, 8줄까지 적을 수 있어요." wide>
        <textarea className="field-input" value={form.keyPoints} onChange={event => set("keyPoints", event.target.value)} required />
      </Field>
      <Field label="자주 하는 오해" wide>
        <textarea className="field-input is-short" value={form.misconception} maxLength={1000} onChange={event => set("misconception", event.target.value)} required />
      </Field>
      <Field label="실제 상품에서 확인할 것" help="한 줄에 하나씩, 8줄까지 적을 수 있어요." wide>
        <textarea className="field-input" value={form.checklist} onChange={event => set("checklist", event.target.value)} required />
      </Field>
      <Field label="구조 그림" help="미리 만들어 둔 그림 가운데 하나를 골라요. 없음으로 두면 그림 자리가 나오지 않아요. 숫자로 보기와 막대, 선, 표 같은 그림은 여기서 고치지 않아요." wide>
        <select className="field-input" value={form.diagramKey} onChange={event => set("diagramKey", event.target.value)}>
          <option value="">없음</option>
          {unknownDiagram && <option value={form.diagramKey}>{form.diagramKey} (만들어 둔 그림이 없어 나오지 않아요)</option>}
          {diagramChoices.map(item => <option key={item.key} value={item.key}>{item.label}</option>)}
        </select>
      </Field>
      {form.diagramKey && !unknownDiagram && <div className="is-wide ad-diagram"><ConceptDiagram kind={form.diagramKey} /></div>}
      <Field label="출처 이름">
        <input className="field-input" value={form.sourceName} maxLength={200} onChange={event => set("sourceName", event.target.value)} required />
      </Field>
      <Field label="출처 주소">
        <input className="field-input" type="url" value={form.sourceUrl} maxLength={600} placeholder="https://" onChange={event => set("sourceUrl", event.target.value)} required />
      </Field>
    </>
  );
}
