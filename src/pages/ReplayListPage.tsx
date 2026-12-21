import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import Header from "../components/Header";
import LabSubnav from "../components/LabSubnav";
import SiteFooter from "../components/SiteFooter";
import SubPageHeader from "../components/SubPageHeader";
import LoadError from "../components/LoadError";
import { PageSkeleton } from "../components/Skeleton";
import { api } from "../api/client";
import type { ReplayScenarioList, ReplaySessionSummary } from "../api/types";
import { useAuth } from "../context/AuthContext";
import "../styles/lab.css";

/** 차트 복기 시작 화면 (/replay) — 평면 헤어라인 시나리오 목록 및 기록. */
export default function ReplayListPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [catalog, setCatalog] = useState<ReplayScenarioList | null>(null);
  const [sessions, setSessions] = useState<ReplaySessionSummary[]>([]);
  const [starting, setStarting] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reload, setReload] = useState(0);

  useEffect(() => {
    api.getReplayScenarios().then(setCatalog).catch(() => setError("시나리오를 불러오지 못했습니다."));
  }, [reload]);

  useEffect(() => {
    if (!user) return;
    api.getReplaySessions().then(setSessions).catch(() => setSessions([]));
  }, [user]);

  const start = async (scenarioId: string) => {
    setStarting(scenarioId);
    setError(null);
    try {
      const session = await api.startReplay(scenarioId);
      navigate(`/replay/${session.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "세션을 시작하지 못했습니다.");
      setStarting(null);
    }
  };

  const seen = new Set(sessions.filter(session => session.step > 0).map(session => session.scenarioId));

  return (
    <div className="app-page lab-shell">
      <Header />
      <SubPageHeader
        section="practice"
        current="/replay"
        title="차트 복기"
        description="미래 가격은 가린 채 시점별 가격과 공시만 보고 비중을 결정하고, 완료 후 판단 근거를 회고합니다."
        actions={<Link className="lab-btn" to="/learn">개념 학습</Link>}
        help={{
          what: "과거/합성 시세를 한 구간씩만 공개해, '결과를 알고 나서 말하기(사후 편향)' 없이 실제 매매 판단 습관을 점검하는 훈련 도구입니다.",
          steps: [
            "로그인 후 아래 시나리오 중 하나를 선택해 세션을 시작합니다.",
            "공개된 가격과 공시만 보고 보유 비중과 선택 근거를 확정합니다 (되돌리기 불가).",
            "모든 판단을 마치면 수익 결과와 당시 근거를 나란히 비교하며 회고합니다.",
          ],
          note: "합성 데이터 기반 연습입니다. 미래 수익률을 보장하지 않으며 이미 본 시나리오 재도전은 '연습'으로 기록됩니다.",
        }}
      />

      <main className="lab-body">
        <LabSubnav
          active="replay"
          flowHint="5단계 블라인드 복기로 미래 가격을 가린 상태에서 판단 근거를 기록하고 사후 편향 없이 회고하세요."
          nextCta={{ label: "01 시장 레짐 다시 점검 →", to: "/quant", tone: "primary" }}
          secondaryCta={{ label: "02 전략 스튜디오 백테스트", to: "/studio", tone: "secondary" }}
        />
        <div className="lab-auth-bar">
          {user ? (
            <>
              <span><strong>{user.name} 님</strong> 진행 기록과 회고 노트가 계정에 자동 저장됩니다.</span>
              <div className="lab-auth-actions">
                <Link to="/wealth" className="lab-btn">내 자산 연결/진단</Link>
                <Link to="/me" className="lab-btn">내 학습 보기</Link>
              </div>
            </>
          ) : (
            <>
              <span>시나리오 설명은 비회원도 볼 수 있습니다. <strong>로그인</strong>하면 판단 기록, 회고 노트, 자산 연동 기능이 열립니다.</span>
              <div className="lab-auth-actions">
                <Link to="/login" state={{ from: "/replay" }} className="lab-btn is-primary">로그인하고 시작하기</Link>
              </div>
            </>
          )}
        </div>

        {error && !catalog && <div className="lab-pad"><LoadError message={error} onRetry={() => { setError(null); setReload(v => v + 1); }} /></div>}
        {error && catalog && <div className="lab-msg is-err" role="alert">{error}</div>}
        {!catalog && !error && <div className="lab-pad"><PageSkeleton rows={3} variant="list" label="시나리오를 불러오는 중" /></div>}

        {catalog && (
          <>
            <div className="lab-pane-head">
              <h2>시나리오 목록 ({catalog.scenarios.length})</h2>
              <span className="lab-meta">{catalog.notice}</span>
            </div>
            <div className="lab-table-wrap">
              <table className="lab-table">
                <thead>
                  <tr>
                    <th>시나리오</th>
                    <th>종목 유형</th>
                    <th className="is-num">거래일</th>
                    <th className="is-num">판단 횟수</th>
                    <th>버전</th>
                    <th className="is-num">실행</th>
                  </tr>
                </thead>
                <tbody>
                  {catalog.scenarios.map(s => (
                    <tr key={s.id}>
                      <td>
                        <strong>{s.title}</strong>
                        <div className="lab-meta" style={{ maxWidth: "460px", whiteSpace: "normal", marginTop: "2px" }}>{s.summary}</div>
                      </td>
                      <td><span className="lab-tag is-warn">합성 / {s.instrument}</span></td>
                      <td className="is-num">{s.totalDays}일</td>
                      <td className="is-num">{s.decisionCount}회</td>
                      <td className="lab-meta">{s.dataVersion}</td>
                      <td className="is-num">
                        {user ? (
                          <button type="button" className="lab-btn is-primary" disabled={starting !== null} onClick={() => start(s.id)}>
                            {starting === s.id ? "준비 중..." : seen.has(s.id) ? "다시 연습" : "시작"}
                          </button>
                        ) : (
                          <Link to="/login" state={{ from: "/replay" }} className="lab-btn">로그인 필요</Link>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <details className="lab-detail-row">
              <summary>적용 비용 가정 ({catalog.costModel.version})</summary>
              <p style={{ margin: "8px 0 4px", fontSize: "12.5px", color: "var(--text-muted)", fontVariantNumeric: "tabular-nums" }}>
                시작 자금 {catalog.costModel.initialCapital.toLocaleString("ko-KR")}원 / 수수료 {catalog.costModel.commissionPct}% / 슬리피지 {catalog.costModel.slippagePct}% / 매도 세금 {catalog.costModel.sellTaxPct}%
              </p>
              <p className="lab-meta" style={{ margin: 0 }}>{catalog.costModel.note}</p>
            </details>
          </>
        )}

        {sessions.length > 0 && (
          <section aria-label="내 복기 기록">
            <div className="lab-pane-head"><h2>내 복기 기록 ({sessions.length})</h2></div>
            <div className="lab-table-wrap">
              <table className="lab-table">
                <thead>
                  <tr>
                    <th>시나리오</th>
                    <th>상태</th>
                    <th>구분</th>
                    <th className="is-num">시작일</th>
                    <th className="is-num">열기</th>
                  </tr>
                </thead>
                <tbody>
                  {sessions.map(session => (
                    <tr key={session.id}>
                      <td><strong>{session.scenarioTitle}</strong></td>
                      <td>
                        <span className={`lab-tag ${session.status === "COMPLETED" ? "is-good" : "is-warn"}`}>
                          {session.status === "COMPLETED" ? "회고 가능" : `판단 ${session.step}/${session.totalSteps}`}
                        </span>
                      </td>
                      <td className="lab-meta">{session.practice ? "연습" : "첫 도전"}</td>
                      <td className="is-num lab-meta">{new Date(session.createdAt).toLocaleDateString("ko-KR")}</td>
                      <td className="is-num"><Link to={`/replay/${session.id}`} className="lab-btn">이어서 보기</Link></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
