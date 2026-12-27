import { useId, useState } from "react";
import type { MarketObs, MarketSeries } from "../../api/types";
import type { SeriesCopy } from "../../content/marketSeries";
import { dayFull, exchanged, formatValue, pricedNow, yearInterest } from "../../lib/marketSeries";
import AmountInput from "../ui/AmountInput";

const whole = (value: number) => Math.round(value).toLocaleString("ko-KR");

/** 지금 값으로 직접 셈해 보는 칸. 받은 값과 적은 금액만 쓰고, 앞으로의 값은 셈하지 않는다. */
export default function SeriesCalc({ series, copy, parts }: {
  series: MarketSeries;
  copy: SeriesCopy;
  /** 금리 차를 이루는 두 금리. 금리 차 화면에서만 쓴다. */
  parts?: { long: MarketSeries; short: MarketSeries };
}) {
  if (series.value === null || !series.asOf) return null;
  const calc = copy.calc;
  const monthly = series.frequency === "MONTHLY";
  return (
    <section className="section ms-calc" aria-labelledby="ms-calc-title">
      <div className="section-head">
        <h2 id="ms-calc-title">직접 계산해 보기</h2>
        <p>{dayFull(series.asOf, monthly)} 값으로 셈해요.</p>
      </div>
      {calc.kind === "exchange" && <Exchange rate={series.value} past={series.yearAgo} copy={copy} foreign={calc.foreign} start={calc.amount} per={calc.per} />}
      {calc.kind === "interest" && <Interest rate={series.value} past={series.yearAgo} />}
      {calc.kind === "prices" && <Prices rate={series.value} digits={copy.digits} />}
      {calc.kind === "spread" && (parts && parts.long.value !== null && parts.short.value !== null
        ? <Spread long={parts.long.value} short={parts.short.value} result={series.value} />
        : <p className="ms-calc-out">10년 금리에서 2년 금리를 빼면 이 값이 나와요.</p>)}
    </section>
  );
}

function Exchange({ rate, past, copy, foreign, start, per }: { rate: number; past: MarketObs | null; copy: SeriesCopy; foreign: string; start: number; per: number }) {
  const id = useId();
  const [amount, setAmount] = useState(start);
  const ok = !Number.isNaN(amount) && amount > 0;
  const text = (value: number) => (copy.unit === "원" || copy.unit === "엔" ? whole(value) : formatValue(value, 2));
  const now = exchanged(amount, rate, per);
  const before = past ? exchanged(amount, past.value, per) : null;
  return <>
    <div className="ms-calc-in">
      <label className="field-label" htmlFor={id}>바꿀 돈({foreign})</label>
      <AmountInput id={id} value={amount} onChange={setAmount} />
    </div>
    {ok ? (
      <div className="ms-calc-out" aria-live="polite">
        <p><strong>{text(now)}{copy.unit}</strong></p>
        <p>{whole(amount)}{foreign} {per > 1 ? `÷ ${whole(per)} ` : ""}× {formatValue(rate, copy.digits)} = {text(now)}{copy.unit}</p>
        {before !== null && past && (
          <p>{dayFull(past.date)} 환율({formatValue(past.value, copy.digits)})로는 {text(before)}{copy.unit}이었어요. {now === before ? "지금과 같아요." : `지금이 ${text(Math.abs(now - before))}${copy.unit} ${now > before ? "많아요" : "적어요"}.`}</p>
        )}
        <p>은행에서 바꿀 때는 수수료가 붙어 이 값보다 덜 받아요.</p>
      </div>
    ) : <p className="ms-calc-out">바꿀 돈을 숫자로 적어 주세요.</p>}
  </>;
}

function Interest({ rate, past }: { rate: number; past: MarketObs | null }) {
  const id = useId();
  const [amount, setAmount] = useState(1_000_000);
  const ok = !Number.isNaN(amount) && amount > 0;
  const now = yearInterest(amount, rate);
  return <>
    <div className="ms-calc-in">
      <label className="field-label" htmlFor={id}>맡기거나 빌린 돈</label>
      <AmountInput id={id} value={amount} onChange={setAmount} />
    </div>
    {ok ? (
      <div className="ms-calc-out" aria-live="polite">
        <p><strong>1년 이자 {whole(now)}</strong></p>
        <p>{whole(amount)} × {formatValue(rate, 2)}% = {whole(now)}</p>
        {past && <p>{dayFull(past.date)} 금리({formatValue(past.value, 2)}%)로는 {whole(yearInterest(amount, past.value))}이었어요.</p>}
        <p>이 금리가 1년 동안 그대로이고 이자가 한 번만 붙는다고 보고 셈했어요. 세금은 빼지 않았어요.</p>
      </div>
    ) : <p className="ms-calc-out">금액을 숫자로 적어 주세요.</p>}
  </>;
}

function Prices({ rate, digits }: { rate: number; digits: number }) {
  const id = useId();
  const [amount, setAmount] = useState(1_000);
  const ok = !Number.isNaN(amount) && amount > 0;
  const now = pricedNow(amount, rate);
  return <>
    <div className="ms-calc-in">
      <label className="field-label" htmlFor={id}>1년 전에 쓴 돈(달러)</label>
      <AmountInput id={id} value={amount} onChange={setAmount} />
    </div>
    {ok ? (
      <div className="ms-calc-out" aria-live="polite">
        <p><strong>지금은 {formatValue(now, 2)}달러</strong></p>
        <p>{whole(amount)} × (1 + {formatValue(rate, digits)} ÷ 100) = {formatValue(now, 2)}</p>
        <p>1년 전에 {whole(amount)}달러로 사던 장바구니를 지금 사려면 이만큼 든다는 뜻이에요. 사람마다 사는 물건이 달라 실제로 느끼는 값과는 다를 수 있어요.</p>
      </div>
    ) : <p className="ms-calc-out">금액을 숫자로 적어 주세요.</p>}
  </>;
}

function Spread({ long, short, result }: { long: number; short: number; result: number }) {
  return (
    <div className="ms-calc-out">
      <p><strong>{formatValue(long, 2)}% − {formatValue(short, 2)}% = {formatValue(result, 2)}%p</strong></p>
      <p>10년 금리에서 2년 금리를 뺐어요. {result > 0 ? "10년 금리가 더 높아서 0보다 커요." : result < 0 ? "2년 금리가 더 높아서 0보다 작아요." : "두 금리가 같아서 0이에요."}</p>
    </div>
  );
}
