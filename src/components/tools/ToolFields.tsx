import { useId } from "react";
import { MAX_LOTS, formatLots, parseLots, reading, shown, type Lot } from "../../lib/tools/fields";
import { addLabel, added } from "../../lib/tools/typing";
import type { ChoiceField, Field, LotsField, NumberField, Value, Values } from "../../lib/tools/types";
import Icon from "../Icon";
import Segmented from "../ui/Segmented";
import Tag from "../ui/Tag";
import NumberInput from "./NumberInput";

/** 계산기의 입력칸 묶음. 값을 바꾸면 바로 알린다. 계산하기 단추는 없다. */
export default function ToolFields({ fields, values, problems, onChange }: {
  fields: Field[];
  values: Values;
  /** 잘못된 칸의 id와 고치는 법 */
  problems: Record<string, string>;
  onChange: (id: string, value: Value) => void;
}) {
  return (
    <>
      {fields.filter(field => shown(field, values)).map(field => (
        field.kind === "number"
          ? <NumberBox key={field.id} field={field} value={Number(values[field.id])} problem={problems[field.id]} onChange={value => onChange(field.id, value)} />
          : field.kind === "choice"
            ? <ChoiceBox key={field.id} field={field} value={String(values[field.id])} onChange={value => onChange(field.id, value)} />
            : <LotsBox key={field.id} field={field} value={String(values[field.id])} problem={problems[field.id]} onChange={value => onChange(field.id, value)} />
      ))}
    </>
  );
}

const ids = (...parts: (string | false | undefined)[]) => parts.filter(Boolean).join(" ") || undefined;

function NumberBox({ field, value, problem, onChange }: { field: NumberField; value: number; problem?: string; onChange: (value: number) => void }) {
  const id = useId();
  const read = reading(field, value);
  const note = field.assumed ?? field.help;
  return (
    <div className="tl-field">
      <div className="tl-label">
        <label className="field-label" htmlFor={id}>{field.label}<span className="sr-only"> ({field.unit})</span></label>
        {field.assumed !== undefined && <Tag>가정한 값</Tag>}
      </div>
      <div className="tl-input">
        <NumberInput
          id={id}
          value={value}
          decimals={field.decimals}
          onChange={onChange}
          aria-invalid={problem ? true : undefined}
          aria-describedby={ids(problem && `${id}-problem`, read && `${id}-read`, note && `${id}-note`)}
        />
        <span className="tl-unit" aria-hidden="true">{field.unit}</span>
      </div>
      {(read || field.adds) && (
        <div className="tl-under">
          <span className="tl-read" id={`${id}-read`}>{read}</span>
          {field.adds && (
            <span className="tl-adds">
              {field.adds.map(step => (
                <button key={step} type="button" disabled={value >= field.max} onClick={() => onChange(added(field, value, step))}>
                  {addLabel(field, step)}
                </button>
              ))}
            </span>
          )}
        </div>
      )}
      {problem && <p className="error-text" id={`${id}-problem`}>{problem}</p>}
      {note && <p className="tl-note" id={`${id}-note`}>{field.assumed !== undefined && field.help ? `${field.assumed} ${field.help}` : note}</p>}
    </div>
  );
}

function ChoiceBox({ field, value, onChange }: { field: ChoiceField; value: string; onChange: (value: string) => void }) {
  const id = useId();
  const note = field.options.find(option => option.value === value)?.note ?? field.help;
  // 셋까지는 한눈에 보이게 늘어놓고, 더 많으면 목록에서 고른다.
  const wide = field.options.length > 3;
  return (
    <div className="tl-field">
      {wide ? <label className="field-label" htmlFor={id}>{field.label}</label> : <span className="field-label">{field.label}</span>}
      {wide ? (
        <select id={id} className="field-input" value={value} onChange={event => onChange(event.target.value)} aria-describedby={ids(note && `${id}-note`)}>
          {field.options.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
        </select>
      ) : (
        <Segmented label={field.label} options={field.options} value={value} onChange={onChange} />
      )}
      {note && <p className="tl-note" id={`${id}-note`}>{note}</p>}
    </div>
  );
}

/** 여러 번 나눠 산 가격과 수량. 줄을 더하고 지울 수 있다. */
function LotsBox({ field, value, problem, onChange }: { field: LotsField; value: string; problem?: string; onChange: (value: string) => void }) {
  const id = useId();
  const lots = parseLots(value);
  const change = (next: Lot[]) => onChange(formatLots(next));
  const set = (index: number, lot: Lot) => change(lots.map((before, at) => (at === index ? lot : before)));
  return (
    <div className="tl-field" role="group" aria-labelledby={`${id}-label`} aria-describedby={ids(problem && `${id}-problem`, field.help && `${id}-note`)}>
      <span className="field-label" id={`${id}-label`}>{field.label}</span>
      <ol className="tl-lots">
        {lots.map((lot, index) => (
          <li key={index}>
            <span className="tl-input">
              <NumberInput value={lot.price} decimals={0} onChange={price => set(index, { ...lot, price })} aria-label={`${index + 1}번째로 산 가격 (${field.unit})`} placeholder="가격" />
              <span className="tl-unit" aria-hidden="true">{field.unit}</span>
            </span>
            <span className="tl-input">
              <NumberInput value={lot.count} decimals={0} onChange={count => set(index, { ...lot, count })} aria-label={`${index + 1}번째로 산 수량 (주)`} placeholder="수량" />
              <span className="tl-unit" aria-hidden="true">주</span>
            </span>
            <button type="button" className="tl-lot-remove" disabled={lots.length === 1} onClick={() => change(lots.filter((_, at) => at !== index))} aria-label={`${index + 1}번째 줄 지우기`}>
              <Icon name="close" size={18} />
            </button>
          </li>
        ))}
      </ol>
      {problem && <p className="error-text" id={`${id}-problem`}>{problem}</p>}
      <button type="button" className="btn btn-secondary btn-small" disabled={lots.length >= MAX_LOTS} onClick={() => change([...lots, { price: NaN, count: NaN }])}>
        <Icon name="plus" size={16} />줄 더하기
      </button>
      {field.help && <p className="tl-note" id={`${id}-note`}>{field.help}</p>}
    </div>
  );
}
