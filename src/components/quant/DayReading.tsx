import type { QuantRegimeDto } from "../../api/client";
import { dayLabel } from "../../lib/day";
import { pct } from "../../lib/format";
import Tag from "../ui/Tag";
import { LEVELS, levelOf, readingsOf, reasonOf } from "./words";

const NONE = "받은 값이 없어요";
const number = (value: number | null, digits: number) => value?.toFixed(digits).replace("-", "−") ?? "-";

const METHODS: Record<string, string> = {
  ISOLATION_FOREST: "아이솔레이션 포레스트(Isolation Forest)예요. 값들을 무작위로 나눠 보면서, 쉽게 홀로 떨어지는 날일수록 평소와 다르다고 봐요.",
  ROBUST_Z_FALLBACK: "로버스트 Z(Robust Z)예요. 가운데 값에서 멀리 떨어진 날일수록 평소와 다르다고 봐요.",
};

/** 고른 날에 모델이 무엇을 보고 판단했는지. 원래 이름과 숫자는 접어 둔다. */
export default function DayReading({ day }: { day: QuantRegimeDto }) {
  const method = METHODS[day.detectorEngine];
  return (
    <>
      <p className="qt-reason" role="status">{dayLabel(day.tradeDate)}, {LEVELS[levelOf(day)].label}. {reasonOf(day)}</p>
      <ul className="rows qt-inputs">
        {readingsOf(day).map(reading => (
          <li key={reading.name}>
            <div>
              <h3>{reading.name} {reading.odd && <Tag>눈에 띔</Tag>}</h3>
              <p>{reading.mean}</p>
            </div>
            <p className="qt-value">{reading.value ? <>{reading.before} <strong>{reading.value}</strong></> : NONE}</p>
          </li>
        ))}
      </ul>
      <p className="qt-text">거래대금이 갑자기 늘었는지도 함께 보지만, 그 값은 아직 화면에 보여 드리지 못해요.</p>
      <details className="fold qt-fold">
        <summary>원래 이름과 숫자 보기</summary>
        <div>
          {method && <p>판단 방법은 {method}</p>}
          <dl className="facts">
            <div><dt>이상치 점수, 높을수록 평소와 다름</dt><dd>{number(day.anomalyScore, 4)}</dd></div>
            <div><dt>시장 변동성의 백분위</dt><dd>{day.marketVolPct === null ? "-" : pct(day.marketVolPct * 100, 1)}</dd></div>
            <div><dt>신용 스프레드의 Z 점수, 회사채 AA-와 국고채 3년 기준</dt><dd>{number(day.creditSpreadZ, 2)}</dd></div>
            <div><dt>20일 이동평균을 웃도는 종목의 비율</dt><dd>{day.kospiBreadth === null ? "-" : pct(day.kospiBreadth * 100, 1)}</dd></div>
          </dl>
        </div>
      </details>
    </>
  );
}
