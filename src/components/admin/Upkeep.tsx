import { useState } from "react";
import { Link } from "react-router-dom";
import { ApiError, api } from "../../api/client";
import type { EconCoverage } from "../../api/econCalendar";
import type { AdminOverview, AdminQuantIngest } from "../../api/types";
import { pageLabel } from "../../content/nav";
import { useAction } from "../../hooks/useAction";
import { Skeleton } from "../Skeleton";
import Notice from "../ui/Notice";
import Tag from "../ui/Tag";
import ContentQueue, { type Content } from "./ContentQueue";
import EconCoverageSection from "./EconCoverage";
import type { MailState } from "./inquiry";
import Loaded, { type Source } from "./Loaded";
import { count } from "./text";

export type Health = Awaited<ReturnType<typeof api.checkReadiness>>;

/** 날마다 보지는 않지만 가끔 필요한 일: 초안 게시, 시장 국면 자료, 경제 일정, 서버 상태 */
export default function Upkeep({ content, canIngest, calendar, health, overview, mail }: {
  /** 콘텐츠를 고치는 사람에게만 있다. */
  content: Source<Content> | null;
  canIngest: boolean;
  calendar: Source<EconCoverage>;
  health: Health | null;
  overview: Source<AdminOverview>;
  mail: MailState;
}) {
  return (
    <>
      {content && (
        <section className="section">
          <div className="section-head"><h2>용어와 학습 개념</h2></div>
          <Loaded from={content} what="용어와 개념을" rows={4}>{data => <ContentQueue content={data} />}</Loaded>
        </section>
      )}
      {canIngest && <MarketData />}
      <EconCoverageSection source={calendar} />
      <section className="section">
        <div className="section-head"><h2>서버와 메일</h2></div>
        <ServerState health={health} mail={mail} />
        <details className="fold ad-facts">
          <summary>자료와 모델 버전</summary>
          <Loaded from={overview} what="버전을" rows={2}>
            {data => (
              <dl className="facts">
                <div><dt>용어 사전 자료</dt><dd className="break-anywhere">{data.glossaryContentVersion}</dd></div>
                <div><dt>개념 학습 자료</dt><dd className="break-anywhere">{data.learningContentVersion}</dd></div>
                <div><dt>성향 진단의 글 분석 모델</dt><dd className="break-anywhere">{data.styleModelVersion}</dd></div>
                <div><dt>용어 검색 모델</dt><dd className="break-anywhere">{data.termModelVersion}</dd></div>
              </dl>
            )}
          </Loaded>
        </details>
      </section>
    </>
  );
}

/** 서버 문장에는 파일 위치나 원인이 쌍점 뒤에 붙어 온다. 그 부분만 떼어 할 일과 함께 알린다. */
function explain(reason: unknown): unknown {
  if (!(reason instanceof ApiError) || (reason.status !== 404 && reason.status !== 400)) return reason;
  const at = reason.message.indexOf(": ");
  const detail = at < 0 ? "" : reason.message.slice(at + 2);
  return new Error(reason.status === 404
    ? `자료 파일이 없어요. 이 위치에 파일을 만든 뒤 다시 읽어 주세요. ${detail}`
    : `자료 파일을 읽지 못했어요. 파일을 새로 만든 뒤 다시 읽어 주세요. ${detail}`);
}

function MarketData() {
  const [result, setResult] = useState<AdminQuantIngest | null>(null);
  const { busy, error, run } = useAction();
  const read = () => {
    setResult(null);
    void run(async () => {
      try {
        setResult(await api.ingestAdminQuant());
      } catch (reason) {
        throw explain(reason);
      }
    });
  };

  return (
    <section className="section">
      <div className="section-head">
        <h2>{pageLabel("/quant")} 자료</h2>
        <p>자료 파일을 새로 만들었으면 여기서 다시 읽어 주세요. 그래야 <Link to="/quant">{pageLabel("/quant")}</Link> 화면에 나와요.</p>
      </div>
      {result && (
        <div className="ad-notice">
          <Notice tone="good">
            자료를 다시 읽었어요. 종목별 요인 {count(result.factorRows, "줄")}, 시장 국면 {count(result.regimeRows, "줄")}, 분포 변화 점검 {count(result.driftRows, "줄")}이에요.
            {result.dataSource === "SYNTHETIC_FIXTURE" && " 이 파일은 예시 데이터예요."}
          </Notice>
        </div>
      )}
      {error && <div className="ad-notice"><Notice tone="danger">{error}</Notice></div>}
      <button type="button" className="btn btn-secondary" disabled={busy} onClick={read}>{busy ? "읽는 중…" : "자료 다시 읽기"}</button>
    </section>
  );
}

const TROUBLES: Record<string, string> = {
  TIMEOUT: "5초 안에 답하지 않음",
  UNREACHABLE: "연결하지 못함",
  DOWN: "서버나 데이터베이스에 문제가 있음",
  OUT_OF_SERVICE: "요청을 받지 않는 중",
};

function ServerState({ health, mail }: { health: Health | null; mail: MailState }) {
  return (
    <>
      <dl className="facts ad-facts">
        <div>
          <dt>서버와 데이터베이스</dt>
          <dd>
            {health
              ? <><Tag tone={health.ok ? "good" : "danger"}>{health.ok ? "정상" : TROUBLES[health.status] ?? health.status}</Tag> {health.ok && `${count(health.latencyMs)}ms`}</>
              : <Skeleton width={90} height={20} />}
          </dd>
        </div>
        <div>
          <dt>메일 보내기</dt>
          <dd>{mail === null ? "아직 확인하지 못함" : <Tag tone={mail === "READY" ? "good" : "warn"}>{mail === "READY" ? "켜짐" : "꺼짐"}</Tag>}</dd>
        </div>
      </dl>
      <p className="ad-note ad-facts">
        메일을 실제로 보내려면 서버 설정에 <code>FINMATE_MAIL_HOST</code>와 <code>FINMATE_MAIL_FROM</code>이 있어야 해요.
        {mail === "READY" && " 두 값이 없는 로컬 서버도 켜짐으로 나오는데, 그때는 메일이 나가지 않고 서버 로그에만 남아요."}
        {" "}새 의견이 왔을 때 메일로 알림을 받으려면 <code>FINMATE_FEEDBACK_NOTIFY_TO</code>에 받을 주소를 적어 주세요.
      </p>
    </>
  );
}
