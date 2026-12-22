import { useState } from "react";
import { signedWon, tone, won } from "../../lib/format";
import Notice from "../ui/Notice";
import Segmented from "../ui/Segmented";
import PayoffChart from "./PayoffChart";
import Slider from "./Slider";
import { points } from "./format";

const PER_POINT = 250_000;

/** 만기 지수에 따라 옵션을 사고판 사람의 손익이 어떻게 갈리는지 본다. */
export default function OptionGame() {
  const [kind, setKind] = useState<"call" | "put">("call");
  const [side, setSide] = useState<"buy" | "sell">("buy");
  const [strike, setStrike] = useState(400);
  const [premium, setPremium] = useState(5);
  const [index, setIndex] = useState(408);

  const payoffAt = (at: number) => {
    const worth = kind === "call" ? Math.max(0, at - strike) : Math.max(0, strike - at);
    return (side === "buy" ? worth - premium : premium - worth) * PER_POINT;
  };
  const profit = payoffAt(index);
  const breakEven = kind === "call" ? strike + premium : strike - premium;
  const worst = side === "buy" ? `${won(premium * PER_POINT)}, 낸 프리미엄 전부`
    : kind === "call" ? "한도가 없어요"
    : `${won((strike - premium) * PER_POINT)}, 지수가 0일 때`;

  return (
    <section aria-labelledby="ac-game-title">
      <div className="section-head">
        <h2 id="ac-game-title">만기 지수가 어디면 이익일까요?</h2>
        <p>코스피200 옵션 1계약이에요. 권리를 산 사람과 판 사람의 손익이 어떻게 뒤집히는지 견줘 보세요.</p>
      </div>
      <div className="ac-game">
        <div className="ac-controls">
          <Segmented label="옵션 종류" options={[{ value: "call", label: "콜, 살 권리" }, { value: "put", label: "풋, 팔 권리" }]} value={kind} onChange={setKind} />
          <Segmented label="방향" options={[{ value: "buy", label: "매수, 권리 사기" }, { value: "sell", label: "매도, 권리 팔기" }]} value={side} onChange={setSide} />
          <Slider label="행사가" shown={points(strike)} min={360} max={440} step={2.5} value={strike} onChange={setStrike} />
          <Slider label={side === "buy" ? "낸 프리미엄" : "받은 프리미엄"} shown={`${points(premium)}, ${won(premium * PER_POINT)}`} min={1} max={15} step={0.5} value={premium} onChange={setPremium} />
          <Slider label="만기 지수" shown={points(index)} min={360} max={440} step={1} value={index} onChange={setIndex} />
        </div>
        <div className="ac-result">
          <div className="panel">
            <p className="ac-amount" role="status">만기 손익 <strong className={`chg ${tone(profit)}`}>{signedWon(profit)}</strong></p>
            <PayoffChart
              label={`만기 지수에 따른 손익 그래프. 행사가 ${strike}, 손익분기점 ${breakEven}, 만기 지수가 ${index}이면 ${signedWon(profit)}`}
              strike={strike}
              breakEven={breakEven}
              index={index}
              payoffAt={payoffAt}
            />
            <dl className="facts">
              <div><dt>손익분기점</dt><dd>{points(breakEven)}</dd></div>
              <div><dt>가장 크게 잃으면</dt><dd>{worst}</dd></div>
            </dl>
            <p className="ac-basis">수수료와 세금을 빼지 않은 계산이에요.</p>
          </div>
          {side === "sell" && (
            <Notice tone="warn">옵션 매도까지 하려면 기본예탁금 2,000만 원이 필요해요. 지수가 크게 움직이면 맡긴 돈보다 더 잃을 수 있어요.</Notice>
          )}
        </div>
      </div>
    </section>
  );
}
