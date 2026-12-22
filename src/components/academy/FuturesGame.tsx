import { useState } from "react";
import { signedPct, signedWon, tone, won } from "../../lib/format";
import Notice from "../ui/Notice";
import Segmented from "../ui/Segmented";
import Slider from "./Slider";
import { points } from "./format";

/** 개인이 선물을 거래하려면 맡겨 두어야 하는 돈 */
const DEPOSIT = 10_000_000;

/** 코스피200 선물의 승수가 손익에 미치는 크기를 본다. */
export default function FuturesGame() {
  const [size, setSize] = useState<"full" | "mini">("full");
  const [side, setSide] = useState<"buy" | "sell">("buy");
  const [entry, setEntry] = useState(400);
  const [current, setCurrent] = useState(404);
  const [contracts, setContracts] = useState(1);

  const perPoint = (size === "mini" ? 50_000 : 250_000) * contracts;
  const profit = (current - entry) * (side === "buy" ? 1 : -1) * perPoint;
  const onDeposit = (profit / DEPOSIT) * 100;

  return (
    <section aria-labelledby="ac-game-title">
      <div className="section-head">
        <h2 id="ac-game-title">지수가 1포인트 움직이면 얼마일까요?</h2>
        <p>코스피200 선물은 맡긴 돈보다 훨씬 큰 금액을 움직여요. 값을 바꿔 가며 손익이 얼마나 커지는지 보세요.</p>
      </div>
      <div className="ac-game">
        <div className="ac-controls">
          <Segmented label="상품" options={[{ value: "full", label: "일반 선물" }, { value: "mini", label: "미니 선물" }]} value={size} onChange={setSize} />
          <Segmented label="방향" options={[{ value: "buy", label: "매수, 오르면 이익" }, { value: "sell", label: "매도, 내리면 이익" }]} value={side} onChange={setSide} />
          <Slider label={side === "buy" ? "산 지수" : "판 지수"} shown={points(entry)} min={300} max={500} step={0.5} value={entry} onChange={setEntry} />
          <Slider label="지금 지수" shown={points(current)} min={300} max={500} step={0.5} value={current} onChange={setCurrent} />
          <Slider label="계약 수" shown={`${contracts}계약`} min={1} max={10} step={1} value={contracts} onChange={setContracts} />
        </div>
        <div className="ac-result">
          <div className="panel">
            <p className="ac-amount" role="status">손익 <strong className={`chg ${tone(profit)}`}>{signedWon(profit)}</strong></p>
            <dl className="facts">
              <div><dt>1포인트에 움직이는 돈</dt><dd>{won(perPoint)}</dd></div>
              <div><dt>계약 전체 금액</dt><dd>{won(current * perPoint)}</dd></div>
              <div><dt>기본예탁금 1,000만 원에 견주면</dt><dd className={`chg ${tone(onDeposit)}`}>{signedPct(onDeposit)}</dd></div>
            </dl>
            <p className="ac-basis">수수료와 세금을 빼지 않은 계산이에요.</p>
          </div>
          {onDeposit <= -30 && (
            <Notice tone="warn">
              기본예탁금의 30%가 넘는 손실이에요. 실제로는 증거금이 모자라면 돈을 더 넣으라는 요구(마진콜)를 받고, 넣지 못하면 강제로 정리(반대매매)될 수 있어요.
            </Notice>
          )}
        </div>
      </div>
    </section>
  );
}
