import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, type ChartLabSavedDto, type StudioSavedRunDto, type WealthHoldingDto } from "../../api/client";
import type { ReplaySessionSummary } from "../../api/types";
import LoadError from "../../components/LoadError";
import { PageSkeleton } from "../../components/Skeleton";
import SectionHead from "../../components/ui/SectionHead";
import { useLoad } from "../../hooks/useLoad";
import { dayLabel, dayOf } from "../../lib/day";

/** 서버가 한 번에 주는 채점 기록의 수 */
const ATTEMPT_PAGE = 20;

/** 기록: 채점한 기록과 실험실에서 남긴 것 */
export default function MyRecords({ userId }: { userId: string }) {
  const attempts = useLoad(userId, () => api.getQuizAttempts());
  return (
    <>
      <section aria-labelledby="my-attempts-title">
        <SectionHead
          id="my-attempts-title"
          title="최근 채점 기록"
          lead={`확인 문제, 오늘의 학습, 투운사 문제를 채점할 때마다 한 줄씩 남아요. 최근 ${ATTEMPT_PAGE}번까지 보여 드려요.`}
        />
        {!attempts.data ? (
          attempts.failed ? <LoadError message="채점 기록을 불러오지 못했어요." onRetry={attempts.reload} />
            : <PageSkeleton rows={4} label="채점 기록을 불러오는 중입니다" />
        ) : attempts.data.items.length === 0 ? (
          <p className="my-empty-line">아직 채점한 기록이 없어요. <Link to="/today">오늘의 학습</Link>을 풀면 여기에 남아요.</p>
        ) : (
          <ul className="rows">
            {attempts.data.items.map(item => (
              <li key={item.id}>
                <div>
                  <h3>{item.title ?? (item.slug === "glossary" ? "용어 확인 문제" : item.slug)}</h3>
                  <p>{dayLabel(dayOf(item.attemptedAt))}, {item.total}문제 중 {item.correctCount}개 맞음</p>
                </div>
                <strong className="my-score">{item.scorePercent}점</strong>
              </li>
            ))}
          </ul>
        )}
      </section>
      <LabRecords />
    </>
  );
}

const PREDICT_KEY = "naran.predict.stats.v1";
const WEALTH_KEY = "naran.wealth.localHoldings.v1";

function readStored<T>(key: string, pick: (value: unknown) => T, fallback: T): T {
  try {
    return pick(JSON.parse(localStorage.getItem(key) ?? "null"));
  } catch {
    return fallback;
  }
}

const count = (value: unknown) => (typeof value === "number" && Number.isFinite(value) && value > 0 ? Math.floor(value) : 0);

interface LabData {
  replays: ReplaySessionSummary[];
  runs: StudioSavedRunDto[];
  drawings: ChartLabSavedDto[];
  holdings: WealthHoldingDto[];
}

/** 실험실에서 남긴 기록. 한 가지를 못 불러와도 나머지는 보여 준다. */
function LabRecords() {
  const [data, setData] = useState<LabData | null>(null);
  const [predict] = useState(() => readStored(PREDICT_KEY, value => {
    const saved = (value ?? {}) as { played?: unknown; wins?: unknown };
    return { played: count(saved.played), wins: Math.min(count(saved.wins), count(saved.played)) };
  }, { played: 0, wins: 0 }));
  const [localHoldings] = useState(() => readStored(WEALTH_KEY, value => (Array.isArray(value) ? value.length : 0), 0));

  useEffect(() => {
    let current = true;
    const items = <T,>(result: PromiseSettledResult<{ items: T[] }>) => (result.status === "fulfilled" ? result.value.items : []);
    void Promise.allSettled([api.getReplaySessions(), api.getStudioRuns(), api.getChartLabSaved(), api.getWealthHoldings()])
      .then(([replays, runs, drawings, holdings]) => {
        if (current) setData({ replays: replays.status === "fulfilled" ? replays.value : [], runs: items(runs), drawings: items(drawings), holdings: items(holdings) });
      });
    return () => { current = false; };
  }, []);

  if (!data) return null;
  const open = data.replays.find(session => session.status === "IN_PROGRESS");
  const owned = data.holdings.length || localHoldings;
  const rows = [
    {
      title: "예측 챌린지", to: "/predict",
      note: predict.played > 0 ? `${predict.played}번 중 ${predict.wins}번 맞혔어요.` : "뒤를 가린 차트의 방향을 맞혀 보세요.",
    },
    {
      title: "차트 복기", to: open ? `/replay/${open.id}` : "/replay",
      note: open ? `${open.scenarioTitle}, 판단 ${open.step}/${open.totalSteps}까지 했어요.`
        : data.replays.length > 0 ? `${data.replays.length}번 해 봤어요. 최근에는 ${data.replays[0].scenarioTitle}.` : "지난 차트를 보며 판단과 근거를 적어 보세요.",
    },
    {
      title: "전략 백테스트", to: "/studio",
      note: data.runs.length > 0 ? `${data.runs.length}개를 저장했어요. 최근에는 ${data.runs[0].name}.` : "매매 규칙을 비용까지 빼고 검증해 보세요.",
    },
    {
      title: "차트 작도", to: "/chart-lab",
      note: data.drawings.length > 0 ? `${data.drawings.length}개를 저장했어요. 최근에는 ${data.drawings[0].symbolName}.` : "그린 추세선이 실제로 맞았는지 확인해 보세요.",
    },
    {
      title: "보유 자산 점검", to: "/wealth",
      note: owned > 0 ? `${owned}개 종목을 적어 두었어요.` : "가진 자산이 어디로 쏠렸는지 계산해 보세요.",
    },
    { title: "편향 리포트", to: "/me/bias-report", note: "위 기록에서 내 판단이 쏠리는 방향을 보여 드려요." },
  ];
  return (
    <section className="section" aria-labelledby="my-lab-title">
      <SectionHead id="my-lab-title" title="투자 실험실" />
      <ul className="rows">
        {rows.map(row => (
          <li key={row.to}>
            <div><h3>{row.title}</h3><p>{row.note}</p></div>
            <Link className="btn btn-secondary btn-small" to={row.to} aria-label={`${row.title} 열기`}>열기</Link>
          </li>
        ))}
      </ul>
    </section>
  );
}
