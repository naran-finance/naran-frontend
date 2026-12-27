import { useId } from "react";
import type { SceneInfo, SceneView } from "../../api/scenes";
import { won } from "../../lib/format";
import { dayFull } from "../../lib/marketSeries";
import {
  closeMoves, evenMoves, exchangeWon, extremes, loanCost, movedShare, movesOf, termFields, termProblem,
  type LoanTerms, type Move, type TermField, type Terms,
} from "../../lib/scene";
import NumberInput from "../tools/NumberInput";
import { dollars, rateText } from "./words";
import "../../styles/tools.css";

/** 사람이 바꿀 수 있는 금액과 비용. 처음 값의 까닭을 함께 적는다. */
export function TermsForm({ scene, terms, onChange }: { scene: SceneInfo; terms: Terms; onChange: (next: Terms) => void }) {
  return (
    <section className="section" aria-labelledby="sc-terms-title">
      <div className="section-head">
        <h2 id="sc-terms-title">금액과 비용 바꾸기</h2>
        <p>내 형편에 맞게 바꾸면 바로 다시 계산해요. 이 브라우저에만 남아요.</p>
      </div>
      <div className="sc-terms">
        {termFields(scene.kind).map(field => <TermBox key={field.id} field={field} value={terms[field.id]} onChange={value => onChange({ ...terms, [field.id]: value })} />)}
      </div>
    </section>
  );
}

function TermBox({ field, value, onChange }: { field: TermField; value: number; onChange: (value: number) => void }) {
  const id = useId();
  const problem = termProblem(field, value);
  return (
    <div className="tl-field">
      <div className="tl-label"><label className="field-label" htmlFor={id}>{field.label}<span className="sr-only"> ({field.unit})</span></label></div>
      <div className="tl-input">
        <NumberInput id={id} value={value} decimals={field.decimals} onChange={onChange} aria-invalid={problem ? true : undefined} aria-describedby={problem ? `${id}-problem ${id}-note` : `${id}-note`} />
        <span className="tl-unit" aria-hidden="true">{field.unit}</span>
      </div>
      {problem && <p className="error-text" id={`${id}-problem`}>{problem}</p>}
      <p className="tl-note" id={`${id}-note`}>{field.basis}</p>
    </div>
  );
}

const loanTerms = (terms: Terms): LoanTerms => ({ principal: terms.amount, marginPct: terms.marginPct, feePct: terms.feePct });
const share = (value: number) => `${Math.round(value * 100)}%`;
const FIX = <p className="error-text">금액과 비용을 고치면 다시 계산해요.</p>;

/** 판단하는 날에 놓인 형편. 그날까지의 값으로만 계산한다. */
export function MoneyNow({ view, terms, valid }: { view: SceneView; terms: Terms; valid: boolean }) {
  const { points, scene, firstAt } = view;
  const last = points.length - 1;
  const moves = movesOf(view.decisions);
  const done = movedShare(moves);
  if (!valid) return FIX;
  if (scene.kind === "FIX_LOAN") {
    const floating = points.slice(firstAt).reduce((rate, point) => point.second ?? rate, points[firstAt].second ?? 0) + terms.marginPct;
    const fixed = points[last].value + terms.marginPct;
    const month = (rate: number) => `한 달 이자 ${dollars(terms.amount * rate / 1200)}`;
    const paid = loanCost(points, firstAt, last, moves, loanTerms(terms));
    return (
      <dl className="stats sc-now">
        <div><dt>지금 변동금리</dt><dd>{rateText(floating)}</dd><dd>전부 변동이면 {month(floating)}</dd></div>
        <div><dt>오늘 고정하면</dt><dd>{rateText(fixed)}</dd><dd>전부 고정하면 {month(fixed)}</dd></div>
        {view.step > 0 && <div><dt>지금까지 고정한 몫</dt><dd>{share(done)}</dd><dd>낸 이자와 비용 {dollars(paid.total)}</dd></div>}
      </dl>
    );
  }
  const kind = scene.kind;
  const buy = kind === "BUY_FOREIGN";
  const today = exchangeWon(points, [{ at: last, share: 1 }], { amount: terms.amount, feePct: terms.feePct }, kind);
  return (
    <dl className="stats sc-now">
      <div><dt>오늘 전부 바꾼다면</dt><dd>{won(today)}</dd><dd>{dollars(terms.amount)}{buy ? "를 사는 데 드는 돈" : "를 팔아 받는 돈"}, 비용 포함</dd></div>
      {view.step > 0 && <div><dt>지금까지 바꾼 몫</dt><dd>{share(done)}</dd><dd>{done > 0 ? `${buy ? "낸" : "받은"} 돈 ${won(exchangeWon(points, moves, terms, kind))}` : "아직 바꾸지 않았어요"}</dd></div>}
    </dl>
  );
}

/** 끝난 뒤의 셈. 다른 길과 나란히 놓되 어느 쪽이 옳았다고 말하지 않는다. */
export function MoneyResult({ view, terms, valid }: { view: SceneView; terms: Terms; valid: boolean }) {
  const { points, scene, firstAt } = view;
  const last = points.length - 1;
  const mine = movesOf(view.decisions);
  const first: Move[] = [{ at: firstAt, share: 1 }];
  return (
    <section aria-labelledby="sc-money-title">
      <div className="section-head">
        <h2 id="sc-money-title">비용까지 넣은 결과</h2>
        <p>다른 길은 끝까지 본 뒤에야 계산할 수 있는 값이에요. 그날의 판단이 옳았는지를 가려 주지는 않아요.</p>
      </div>
      {!valid ? FIX : scene.kind === "FIX_LOAN" ? loan() : exchange(scene.kind)}
    </section>
  );

  function loan() {
    const cost = (moves: Move[]) => loanCost(points, firstAt, last, moves, loanTerms(terms));
    const own = cost(mine);
    return (
      <dl className="stats">
        <div><dt>내 판단</dt><dd>{dollars(own.total)}</dd><dd>이자 {dollars(own.interest)}, 고정 비용 {dollars(own.fee)}</dd></div>
        <div><dt>끝까지 변동금리였다면</dt><dd>{dollars(cost([]).total)}</dd></div>
        <div><dt>첫날 절반만 고정했다면</dt><dd>{dollars(cost([{ at: firstAt, share: 0.5 }]).total)}</dd></div>
        <div><dt>첫날 전부 고정했다면</dt><dd>{dollars(cost(first).total)}</dd></div>
      </dl>
    );
  }

  function exchange(kind: Exclude<SceneInfo["kind"], "FIX_LOAN">) {
    const total = (moves: Move[]) => exchangeWon(points, moves, terms, kind);
    const closed = closeMoves(mine, last);
    const left = 1 - movedShare(mine);
    const { low, high } = extremes(points, firstAt, last);
    const at = (index: number) => total([{ at: index, share: 1 }]);
    const buy = kind === "BUY_FOREIGN";
    return (
      <>
        <dl className="stats">
          <div><dt>내 판단</dt><dd>{won(total(closed))}</dd><dd>{left > 0 ? `남은 ${share(left)}는 끝나는 날에 바꿨어요` : "끝나는 날 전에 모두 바꿨어요"}</dd></div>
          <div><dt>첫날 전부 바꿨다면</dt><dd>{won(at(firstAt))}</dd></div>
          <div><dt>매주 똑같이 나눴다면</dt><dd>{won(total(evenMoves(firstAt, last)))}</dd></div>
          <div><dt>끝나는 날 전부 바꿨다면</dt><dd>{won(at(last))}</dd></div>
        </dl>
        <p className="rp-hint">
          {dollars(terms.amount)}를 {buy ? "사는 데 드는" : "팔아 받는"} 돈이에요. 하루에 전부 바꿨다면 {dayFull(points[low].date)}에 {won(at(low))}으로 가장 적었고, {dayFull(points[high].date)}에 {won(at(high))}으로 가장 많았어요.
          그날이 언제인지는 지나고 나서야 알 수 있어요.
        </p>
      </>
    );
  }
}
