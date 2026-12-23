import { Link, useSearchParams } from "react-router-dom";
import { pageLabel } from "../../content/nav";
import { pct, won } from "../../lib/format";
import Tabs from "../ui/Tabs";
import Tag from "../ui/Tag";
import { CASH_CAP_PCT, type Diagnosis, type ModelResult } from "./diagnosis";

const MODELS = [
  {
    value: "equal", label: "똑같이 나누기", code: "EQUAL_WEIGHT",
    about: "여섯 자산군에 같은 금액을 넣는 방법이에요. 아무 판단도 넣지 않아서 비교의 출발점이 돼요.",
  },
  {
    value: "balance", label: "위험 균형", code: "RISK_PARITY_INV_VOL",
    about: `값이 크게 흔들리는 자산은 적게, 덜 흔들리는 자산은 많이 넣어서 자산마다 지는 위험을 비슷하게 맞추는 방법이에요. 현금성은 ${CASH_CAP_PCT}%까지만 넣어요.`,
  },
  {
    value: "market", label: "시장 국면 반영", code: "REGIME_AWARE_SANDBOX",
    about: "위험 균형에서 출발해, 시장이 불안하면 주식을 줄이고 채권, 현금성, 금을 늘리는 방법이에요.",
  },
];

const MARKET: Record<string, string> = {
  NORMAL: "지금 시장을 정상으로 판단해서 위험 균형과 비중이 같아요.",
  CAUTION: "지금 시장을 주의 상태로 판단해서 주식을 줄였어요.",
  HIGH_RISK: "지금 시장을 위험 상태로 판단해서 주식을 많이 줄였어요.",
};

/** 세 가지 배분 방법에 내 금액을 넣어 본 표 */
export default function ModelCompare({ diagnosis }: { diagnosis: Diagnosis }) {
  const [params, setParams] = useSearchParams();
  if (diagnosis.totalAmountKrw <= 0) return null;
  const picked = MODELS.find(item => item.value === params.get("model")) ?? MODELS[0];
  const model = diagnosis.raModels.find(item => item.code === picked.code);
  return (
    <section className="section" aria-labelledby="we-model-title">
      <div className="section-head">
        <h2 id="we-model-title">참고 배분과 비교하기</h2>
        <p>내 금액을 세 가지 방법으로 나누면 얼마씩인지 셈해 봤어요. 비교용 계산이고, 이렇게 바꾸라고 추천하는 것이 아니에요.</p>
      </div>
      <Tabs label="배분 방법" tabs={MODELS} value={picked.value} onChange={value => setParams({ model: value }, { replace: true, preventScrollReset: true })}>
        <p className="we-about">{picked.about}</p>
        {picked.value === "market" && model && <MarketState level={diagnosis.currentRegimeLevel} source={diagnosis.regimeSource} />}
        {model && !model.proLocked ? <ModelTable model={model} />
          : model ? <p className="we-about">이 방법의 비중은 지금 볼 수 없어요.</p>
          : <p className="we-about">시장 상태는 서버가 판단해요. 지금은 적은 자산을 서버로 보내지 않아서 셈할 수 없어요. 저장할 곳을 내 계정으로 바꾸고 계산하면 볼 수 있어요.</p>}
      </Tabs>
    </section>
  );
}

function MarketState({ level, source }: { level: string; source: string }) {
  const text = MARKET[level];
  if (!text) return <p className="we-about">판단한 시장 상태가 아직 없어서 위험 균형과 비중이 같아요.</p>;
  return (
    <p className="we-about">
      {source === "SYNTHETIC_FIXTURE" && <><Tag>예시 데이터</Tag> </>}
      {text} 판단 근거는 <Link to="/quant">{pageLabel("/quant")}</Link>에서 볼 수 있어요.
    </p>
  );
}

function ModelTable({ model }: { model: ModelResult }) {
  return (
    <>
      <div className="table-wrap">
        <table className="table we-models">
          <thead><tr><th scope="col">자산군</th><th scope="col">내 비중</th><th scope="col">참고 비중</th><th scope="col">참고 금액보다</th></tr></thead>
          <tbody>
            {model.allocations.map(item => (
              <tr key={item.assetClass}>
                <th scope="row">{item.label}</th>
                <td>{pct(item.currentWeightPct, 1)}</td>
                <td>{pct(item.targetWeightPct, 1)}</td>
                <td>{gap(item.deltaKrw)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="we-note">이렇게 나눴을 때 한 해 동안 값이 흔들리는 정도(<Link to="/learn?concept=volatility">변동성</Link>)는 {pct(model.estimatedVolPct, 1)}로 셈했어요. 자산군마다 정해 둔 교육용 숫자를 써서 실제와는 달라요.</p>
    </>
  );
}

/** deltaKrw는 참고 금액에서 내 금액을 뺀 값이다. */
function gap(deltaKrw: number | null): string {
  if (deltaKrw === null) return "-";
  if (deltaKrw === 0) return "같음";
  return deltaKrw > 0 ? `${won(deltaKrw)} 적음` : `${won(-deltaKrw)} 많음`;
}
