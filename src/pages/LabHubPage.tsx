import { useState } from "react";
import { Link } from "react-router-dom";
import { api } from "../api/client";
import { scenesApi } from "../api/scenes";
import { predictRecordsApi } from "../api/predictRecords";
import Icon, { type IconName } from "../components/Icon";
import { loadScore } from "../components/predict/round";
import IconTile from "../components/ui/IconTile";
import PageHead from "../components/ui/PageHead";
import SectionHead from "../components/ui/SectionHead";
import Tag from "../components/ui/Tag";
import type { CatTone } from "../components/ui/tone";
import { pageLabel } from "../content/nav";
import { useAuth } from "../context/AuthContext";
import { useCapabilities } from "../context/CapabilitiesContext";
import { useLoad } from "../hooks/useLoad";
import { predictLine, priceKind, quantKind, replayLine, roundKind } from "../lib/labRecord";
import "../styles/lab.css";

/** 규칙과 숫자로 확인하는 실험. kind를 적지 않은 것은 상품 시세를 쓰고, 그 출처는 자료 상태 알림에서 온다. */
const TOOLS: { to: string; icon: IconName; tone: CatTone; desc: string; kind?: string }[] = [
  { to: "/studio", icon: "chart", tone: "slate", desc: "정한 규칙대로 사고팔았다면 어땠을지, 비용까지 빼고 지난 시세로 계산해요." },
  { to: "/chart-lab", icon: "line", tone: "moss", desc: "차트에 추세선과 목표가를 긋고, 그런 선이 과거에 맞았는지 확인해요. 로그인이 필요해요." },
  { to: "/practice", icon: "flask", tone: "ochre", desc: "금리나 주가가 크게 변하면 내 배분의 손익이 얼마나 달라지는지 계산해요.", kind: "예시 상품" },
  { to: "/protocol", icon: "repeat", tone: "teal", desc: "가상 주문이 증권사와 거래소를 오가는 전문을 보고, 중간에 사라지면 어떻게 되찾는지 확인해요.", kind: "가상 주문" },
];

/** 읽는 중이거나 읽지 못한 기록도 한 줄로 알린다. */
function line<T>(load: { data: T | null; failed: boolean }, say: (data: T) => string): string {
  if (load.data) return say(load.data);
  return load.failed ? "기록을 불러오지 못했어요" : "불러오는 중이에요";
}

/** 실험실 홈. 실험을 한 화면에서 고르고, 실험마다 어떤 자료로 하는지 먼저 밝힌다. */
export default function LabHubPage() {
  const { user } = useAuth();
  const { fundsSource } = useCapabilities();
  const [here] = useState(loadScore);
  const replays = useLoad(user ? `lab-replays:${user.id}` : null, () => api.getReplaySessions());
  const predicts = useLoad(user ? `lab-predicts:${user.id}` : null, predictRecordsApi.summary);
  const quant = useLoad("lab-quant", api.getQuantOverview);

  const scenes = useLoad("lab-scenes", scenesApi.list);
  const series = useLoad("lab-series", api.getMarketSeries);

  const prices = priceKind(fundsSource);
  const rounds = roundKind(series.data ? series.data.series.some(item => item.id === "USD_KRW" && item.value !== null) : null, prices);
  const real = (scenes.data?.scenes.length ?? 0) > 0;
  const quantData = quantKind(quant.data);
  const open = replays.data?.find(session => session.status === "IN_PROGRESS");
  const solved = user ? (predicts.data?.total ?? 0) > 0 : here.played > 0;

  return (
    <main className="page">
      <PageHead title="투자 실험실" lead="지난 차트로 판단을 연습하고, 내가 세운 규칙을 숫자로 확인해요. 실제 돈은 쓰지 않고, 무엇을 사라고 권하지도 않아요." />

      <ul className="lab-main">
        <li className="panel lab-card">
          <div className="lab-card-head">
            <IconTile icon="replay" tone="teal" />
            <div>
              <h2 className="lab-name">{pageLabel("/replay")} {real && <Tag>실제 자료</Tag>} <Tag>예시 자료</Tag></h2>
              <p>
                {real ? "실제로 있었던 환율과 금리로 환전이나 대출 금리 고정을 정하고, 만들어 낸 주식 시세로 보유 비중을 정해요." : "뒤를 가린 차트에서 얼마나 들고 있을지 정해요."}
                {" "}끝나면 내 판단과 근거를 돌아봐요.
              </p>
            </div>
          </div>
          <dl className="lab-facts">
            <div><dt>걸리는 시간</dt><dd>한 번에 10분쯤</dd></div>
            <div><dt>내 기록</dt><dd>{user ? line(replays, replayLine) : "로그인하면 판단과 회고가 계정에 남아요"}</dd></div>
          </dl>
          {open
            ? <Link className="btn btn-primary" to={`/replay/${open.id}`}>하던 복기 이어서 하기</Link>
            : <Link className="btn btn-primary" to="/replay">복기 시작하기</Link>}
        </li>

        <li className="panel lab-card">
          <div className="lab-card-head">
            <IconTile icon="target" tone="plum" />
            <div>
              <h2 className="lab-name">{pageLabel("/predict")} {rounds && <Tag>{rounds}</Tag>}</h2>
              <p>{rounds === "실제 자료" ? "실제로 있었던 환율과 금리의 차트에서 몇 주 뒤에 오를지 내릴지 맞혀요." : "뒤를 가린 차트를 보고 며칠 뒤에 오를지 내릴지 맞혀요."}</p>
            </div>
          </div>
          <dl className="lab-facts">
            <div><dt>걸리는 시간</dt><dd>한 문제에 1분쯤</dd></div>
            <div>
              <dt>내 기록</dt>
              <dd>
                {user ? line(predicts, predictLine)
                  : here.played > 0 ? `이 기기에서 ${here.played}번 풀었어요. 로그인하면 계정에 남아요`
                  : "로그인 없이 풀 수 있고, 로그인하면 계정에 남아요"}
              </dd>
            </div>
          </dl>
          <Link className="btn btn-primary" to="/predict">{solved ? "이어서 풀기" : "예측 시작하기"}</Link>
        </li>
      </ul>
      <p className="lab-note">끝까지 마친 주식 시나리오는 <Link to="/me/bias-report">{pageLabel("/me/bias-report")}</Link>에 모여서, 내 판단이 어느 쪽으로 쏠리는지 볼 수 있어요.</p>

      <section className="section" aria-labelledby="lab-tools-title">
        <SectionHead id="lab-tools-title" title="규칙과 숫자로 확인하기" lead="감으로 정한 것이 과거에도 통했는지, 값을 바꿔 가며 계산해 봐요." />
        <ul className="rows lab-tools">
          {TOOLS.map(tool => {
            const kind = tool.kind ?? prices;
            return (
              <li key={tool.to}>
                <IconTile icon={tool.icon} tone={tool.tone} />
                <Link to={tool.to}>
                  <strong className="lab-name">{pageLabel(tool.to)} {kind && <Tag>{kind}</Tag>}</strong>
                  <span>{tool.desc}</span>
                </Link>
                <Icon name="next" size={20} />
              </li>
            );
          })}
        </ul>
      </section>

      <section className="section lab-extra" aria-labelledby="lab-more-title">
        <SectionHead id="lab-more-title" title="더 해 보기" lead="작은 모델이 계산한 결과를 살펴보는 화면이에요. 투자 판단에 쓰려고 만든 것이 아니에요." />
        <ul className="lab-more">
          <li>
            <Link to="/quant">
              <strong className="lab-name">{pageLabel("/quant")} {quantData && <Tag>{quantData}</Tag>}</strong>
              <span>
                {quantData === "예시 자료" ? "예시 자료로 계산한 결과예요. 실제 시장의 상태가 아니에요."
                  : "모델이 시장을 평소와 얼마나 다르게 보는지, 무엇을 보고 그렇게 판단했는지 보여 줘요."}
              </span>
            </Link>
            <Icon name="next" size={18} />
          </li>
          <li>
            <Link to="/models">
              <strong className="lab-name">{pageLabel("/models")} <Tag>학습용 모델</Tag></strong>
              <span>공부하려고 만든 작은 모델 두 개를 써 보고, 얼마나 맞히고 어디서 틀리는지 확인해요.</span>
            </Link>
            <Icon name="next" size={18} />
          </li>
        </ul>
      </section>
    </main>
  );
}
