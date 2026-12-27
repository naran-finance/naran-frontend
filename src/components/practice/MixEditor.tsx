import { useState } from "react";
import { Link } from "react-router-dom";
import type { PracticeProduct } from "../../api/types";
import { won } from "../../lib/format";
import { conceptPath } from "../../lib/learnLinks";
import { plain } from "../diagnosis/plain";
import { MAX_ITEMS, conceptOf, conditionText, conditionsOf, newHolding, sumOf, type Holding, type Mix } from "./model";
import { MoneyInput, NumberField, NumberInput } from "./NumberInput";
import WealthImport from "./WealthImport";

/** 총 예산 안에서 상품을 고르고 크기를 정한다. 금액과 비중은 한쪽을 고치면 다른 쪽이 따라 바뀐다. */
export default function MixEditor({ mix, products, onChange }: {
  mix: Mix;
  products: Map<string, PracticeProduct>;
  onChange: (mix: Mix) => void;
}) {
  const { budget, holdings } = mix;
  const total = sumOf(holdings);
  const left = budget - total;
  const full = holdings.length >= MAX_ITEMS;
  const [picked, setPicked] = useState("");

  const edit = (rowId: string, patch: Partial<Holding>) =>
    onChange({ budget, holdings: holdings.map(holding => (holding.rowId === rowId ? { ...holding, ...patch } : holding)) });

  function add() {
    const product = products.get(picked);
    if (!product) return;
    onChange({ budget, holdings: [...holdings, newHolding(product, left >= 1_000 ? Math.min(left, 1_000_000) : 1_000_000)] });
    setPicked("");
  }

  return (
    <section aria-labelledby="px-mix">
      <div className="section-head">
        <h2 id="px-mix">1. 배분 만들기</h2>
        <p>시작할 수 있게 예시 배분을 넣어 두었어요. 내 배분과 비슷하게 상품과 금액을 바꿔 보세요. 상품의 조건은 모두 예시 데이터예요.</p>
      </div>
      <WealthImport products={products} onImport={onChange} />

      <div className="px-budget">
        <div>
          <label className="field-label" htmlFor="px-budget">총 예산</label>
          <MoneyInput id="px-budget" value={budget} onChange={value => onChange({ budget: value, holdings })} />
        </div>
        <p className={left < 0 ? "is-over" : undefined}>
          담은 금액 {won(total)}.{" "}
          {left < 0 ? `예산보다 ${won(-left)} 많아요.` : left > 0 ? `남은 ${won(left)}은 현금으로 계산해요.` : left === 0 && "예산을 다 썼어요."}
        </p>
        {left < 0 && <button type="button" className="btn btn-secondary btn-small" onClick={() => onChange({ budget: total, holdings })}>예산을 담은 금액에 맞추기</button>}
      </div>

      {holdings.length === 0 ? <div className="empty"><p>담은 상품이 없어요. 아래에서 상품을 골라 더해 주세요.</p></div> : (
        <ul className="rows px-items">
          {holdings.map(holding => (
            <Item
              key={holding.rowId}
              holding={holding}
              product={products.get(holding.productId)}
              budget={budget}
              onEdit={patch => edit(holding.rowId, patch)}
              onRemove={() => onChange({ budget, holdings: holdings.filter(item => item.rowId !== holding.rowId) })}
            />
          ))}
        </ul>
      )}

      <div className="px-add">
        <label className="field-label" htmlFor="px-product">상품 더하기</label>
        <select id="px-product" className="field-input" value={picked} disabled={full} onChange={event => setPicked(event.target.value)}>
          <option value="">{full ? `${MAX_ITEMS}개까지 담을 수 있어요` : "상품을 골라 주세요"}</option>
          {[...new Set([...products.values()].map(product => product.assetClass))].map(assetClass => (
            <optgroup key={assetClass} label={assetClass}>
              {[...products.values()].filter(product => product.assetClass === assetClass).map(product => <option key={product.id} value={product.id}>{product.name}</option>)}
            </optgroup>
          ))}
        </select>
        <button type="button" className="btn btn-secondary" disabled={full || !picked} onClick={add}>더하기</button>
      </div>
    </section>
  );
}

function Item({ holding, product, budget, onEdit, onRemove }: {
  holding: Holding;
  product: PracticeProduct | undefined;
  budget: number;
  onEdit: (patch: Partial<Holding>) => void;
  onRemove: () => void;
}) {
  const conditions = conditionsOf(product);
  const concept = conceptOf(product?.conceptSlug ?? "");
  const weight = budget > 0 ? Number(((holding.amount / budget) * 100).toFixed(2)) : NaN;
  return (
    <li>
      <h3>{holding.label}</h3>
      <div className="px-size">
        <label>
          <span className="sr-only">{holding.label} 금액</span>
          <MoneyInput value={holding.amount} onChange={amount => onEdit({ amount })} />
        </label>
        <label>
          <span className="sr-only">{holding.label} 비중</span>
          <NumberInput unit="%" inputMode="decimal" value={weight} disabled={!(budget > 0)} onChange={percent => onEdit({ amount: Math.round((budget * percent) / 100) })} />
        </label>
      </div>
      <button type="button" className="btn btn-secondary btn-small" aria-label={`${holding.label} 빼기`} onClick={onRemove}>빼기</button>
      {product && (
        <details>
          <summary>{conditions.length > 0 ? `설명과 조건: ${conditions.map(condition => conditionText(condition, holding)).join(", ")}` : "설명"}</summary>
          <p>{plain(product.explanation)}{concept && <> <Link to={conceptPath(concept.slug)}>{concept.title} 개념 읽기</Link></>}</p>
          {conditions.length > 0 && (
            <div className="px-fields">
              {conditions.map(({ key, label, unit, min, max, help }) => (
                <NumberField
                  key={key}
                  id={`${holding.rowId}-${key}`}
                  label={label}
                  help={help}
                  unit={unit}
                  min={min}
                  max={max}
                  inputMode="decimal"
                  value={holding[key]}
                  onChange={value => onEdit({ [key]: value })}
                />
              ))}
            </div>
          )}
        </details>
      )}
    </li>
  );
}
