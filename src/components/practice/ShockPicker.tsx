import type { PracticeScenario } from "../../api/types";
import { SHOCK_FIELDS, describeShocks, sameShocks, scenarioNote, type Shocks } from "./model";
import { NumberField } from "./NumberInput";

/** 준비된 충격 가운데 하나를 고르거나 값을 직접 적는다. 직접 고친 값이 준비된 것과 다르면 아무것도 고르지 않은 상태가 된다. */
export default function ShockPicker({ scenarios, shocks, onPick, onEdit }: {
  scenarios: PracticeScenario[];
  shocks: Shocks;
  onPick: (id: string) => void;
  onEdit: (shocks: Shocks) => void;
}) {
  const active = scenarios.find(scenario => sameShocks(scenario.shocks, shocks));
  return (
    <>
      <fieldset className="px-shocks">
        <legend className="sr-only">준비된 충격</legend>
        {scenarios.map(scenario => (
          <label key={scenario.id}>
            <input type="radio" name="px-shock" checked={scenario.id === active?.id} onChange={() => onPick(scenario.id)} />
            <span>{scenario.name}<small>{scenarioNote(scenario)}</small></span>
          </label>
        ))}
      </fieldset>
      <details className="fold px-own">
        <summary>충격 직접 적기</summary>
        <div className="px-fields">
          {SHOCK_FIELDS.map(({ key, label, unit, min, max, help }) => (
            <NumberField
              key={key}
              id={`px-${key}`}
              label={label}
              help={help}
              unit={unit}
              min={min}
              max={max}
              value={shocks[key]}
              onChange={value => onEdit({ ...shocks, [key]: value })}
            />
          ))}
        </div>
      </details>
      {!active && <p className="px-own-now">직접 적은 충격을 쓰고 있어요. {describeShocks(shocks)}</p>}
    </>
  );
}
