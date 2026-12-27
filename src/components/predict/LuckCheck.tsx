import { CHANCE, luckBand, roundsToTell, standing } from "../../lib/luck";

const count = (value: number) => value.toLocaleString("ko-KR");

/** 맞힌 횟수를, 아무렇게나 고르는 사람이 같은 수만큼 풀었을 때와 견준다. */
export default function LuckCheck({ total, correct }: { total: number; correct: number }) {
  if (total === 0) return null;
  const band = luckBand(total);
  const place = standing(correct, band);
  const at = (hits: number) => (hits / total) * 100;
  const more = place === "within" ? roundsToTell(total, correct) : null;
  const edge = (left: number) => (left < 12 ? "is-start" : left > 88 ? "is-end" : undefined);
  return (
    <div className="pr-luck">
      <h3 className="pr-sub">찍은 사람과 견주면</h3>
      <p className="pr-text">
        {place === "within" && <>{count(total)}번 중 {count(correct)}번은 <strong>아직 운과 구별되지 않아요.</strong></>}
        {place === "above" && <>{count(total)}번 중 {count(correct)}번은 <strong>운만으로는 드물게 나오는 횟수예요.</strong></>}
        {place === "below" && <>{count(total)}번 중 {count(correct)}번은 <strong>찍은 사람보다도 드물게 적은 횟수예요.</strong></>}
        {" "}차트를 보지 않고 셋 중 하나를 찍어도 스무 명 가운데 열아홉 명은 {band.low === band.high ? `${count(band.low)}번` : `${count(band.low)}번에서 ${count(band.high)}번 사이로`} 맞혀요.
      </p>
      <div className="pr-luck-line" role="img" aria-label={`0번부터 ${total}번까지의 줄에서 찍은 사람의 범위는 ${band.low}번에서 ${band.high}번, 나는 ${correct}번이에요.`}>
        <span className={`pr-luck-me ${edge(at(correct)) ?? ""}`} style={{ left: `${at(correct)}%` }}>나 {count(correct)}번</span>
        <div>
          <i className="is-band" style={{ left: `${at(band.low)}%`, width: `${Math.max(at(band.high) - at(band.low), 0.5)}%` }} />
          <i className="is-mean" style={{ left: `${CHANCE * 100}%` }} />
          <i className="is-me" style={{ left: `${at(correct)}%` }} />
        </div>
        <p><span>0번</span><span>회색 칸은 찍어도 흔한 범위, 세로선은 찍은 사람의 평균</span><span>{count(total)}번</span></p>
      </div>
      <p className="pr-fine">
        {place === "within" && (more !== null
          ? `지금의 정답률이 그대로 이어진다면 모두 ${count(more)}번쯤 풀어야 운이 아니라고 말할 수 있어요. 몇 번 맞힌 것으로는 실력인지 알 수 없어요.`
          : "몇 번 맞히고 틀린 것으로는 실력인지 알 수 없어요.")}
        {place === "above" && "그래도 스무 명 가운데 한 명은 운만으로 이 범위를 벗어나요. 1주 뒤는 횡보가 많아서 횡보만 골라도 셋 중 하나보다 자주 맞기도 해요. 실제 투자에서는 비용도 들어요."}
        {place === "below" && "이것도 우연히 나올 수 있어요. 거꾸로 고르면 맞힌다는 뜻은 아니에요."}
      </p>
    </div>
  );
}
