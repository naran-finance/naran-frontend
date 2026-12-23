import { useRef } from "react";
import { Link, useNavigate, useSearchParams } from "react-router-dom";
import { useReadingScroll } from "../hooks/useReadingScroll";
import PageHead from "../components/ui/PageHead";
import { INVESTING_TECHNIQUES, ROADMAP_STAGES, type RoadmapStage } from "../content/investingRoadmap";
import "../styles/investing-roadmap.css";

const LAST = ROADMAP_STAGES.length - 1;

/** 주소의 ?stage= 값. 없거나 잘못된 값은 0단계로 본다. */
function readStage(value: string | null): number {
  const level = Number(value);
  return Number.isInteger(level) && level >= 0 && level <= LAST ? level : 0;
}

const stageUrl = (level: number) => (level === 0 ? "/investing-roadmap" : `/investing-roadmap?stage=${level}`);

/** 금융 기초부터 파생상품까지 공부 순서와 단계별 점검 기준. 고른 단계는 주소(?stage=)에 남는다. */
export default function InvestingRoadmapPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const now = readStage(params.get("stage"));
  const body = useRef<HTMLDivElement>(null);
  useReadingScroll(true, String(now), body);

  return (
    <main className="page">
      <PageHead title="투자 로드맵" lead="금융 기초부터 파생상품까지 여섯 단계로 나눈 공부 순서와, 단계마다 스스로 점검할 기준을 볼 수 있어요." />
      <div className="ir">
        <nav className="ir-stages" aria-label="단계 고르기">
          <ol>
            {ROADMAP_STAGES.map(stage => (
              <li key={stage.level}>
                <Link to={stageUrl(stage.level)} aria-current={stage.level === now ? "page" : undefined}>
                  <strong>{stage.level}단계 {stage.short}</strong>
                  <span>{stage.topics}</span>
                </Link>
              </li>
            ))}
          </ol>
        </nav>
        <div ref={body} className="ir-body" tabIndex={-1}>
          <label className="ir-pick">
            단계 고르기
            <select className="field-input" value={now} onChange={event => navigate(stageUrl(Number(event.target.value)))}>
              {ROADMAP_STAGES.map(stage => <option key={stage.level} value={stage.level}>{stage.level}단계 {stage.short}</option>)}
            </select>
          </label>
          <Stage key={now} stage={ROADMAP_STAGES[now]} />
        </div>
      </div>

      <section className="section ir-techniques">
        <div className="section-head">
          <h2>투자 기법 한눈에 보기</h2>
          <p>기법마다 장점과 위험, 스스로 검증하는 방법을 나란히 놓았어요.</p>
        </div>
        <div className="table-wrap">
          <table className="table">
            <thead>
              <tr>
                <th scope="col">기법</th>
                <th scope="col">생각의 출발점</th>
                <th scope="col">장점</th>
                <th scope="col">위험</th>
                <th scope="col">검증 방법</th>
              </tr>
            </thead>
            <tbody>
              {INVESTING_TECHNIQUES.map(item => (
                <tr key={item.id}>
                  <th scope="row">
                    {item.name}
                    <span>{item.stages.map(level => <Link key={level} to={stageUrl(level)}>{level}단계</Link>)}</span>
                  </th>
                  <td>{item.idea}</td>
                  <td>{item.strength}</td>
                  <td>{item.risk}</td>
                  <td>{item.verify}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="page-note">과거에 통한 기법이 앞으로도 통한다는 보장은 없어요. 고르기 전에 목표 기간과 감당할 수 있는 손실부터 정해 보세요.</p>
      </section>
    </main>
  );
}

function Stage({ stage }: { stage: RoadmapStage }) {
  const before = ROADMAP_STAGES.find(item => item.level === stage.level - 1);
  const next = ROADMAP_STAGES.find(item => item.level === stage.level + 1);
  return (
    <article className="ir-text">
      <header>
        <h2>{stage.level}단계 {stage.title}</h2>
        <p>{stage.summary}</p>
      </header>
      <section>
        <h3>배울 것</h3>
        <ul>{stage.learn.map(text => <li key={text}>{text}</li>)}</ul>
      </section>
      <section>
        <h3>직접 해 볼 것</h3>
        <ul>{stage.tasks.map(text => <li key={text}>{text}</li>)}</ul>
      </section>
      <section>
        <h3>피할 것</h3>
        <ul>{stage.mistakes.map(text => <li key={text}>{text}</li>)}</ul>
      </section>
      <section>
        <h3>{next ? "다음 단계로 넘어가는 기준" : "마지막 단계의 점검 기준"}</h3>
        <p>{stage.nextCriteria}</p>
      </section>
      <section>
        <h3>연습할 화면</h3>
        <ul className="rows">
          {stage.practice.map(link => (
            <li key={link.to}><Link to={link.to}><strong>{link.label}</strong><span>{link.note}</span></Link></li>
          ))}
        </ul>
      </section>
      <nav className="ir-pager" aria-label="이전, 다음 단계">
        {before ? <Link to={stageUrl(before.level)}><span>이전</span>{before.level}단계 {before.short}</Link> : <span />}
        {next && <Link to={stageUrl(next.level)}><span>다음</span>{next.level}단계 {next.short}</Link>}
      </nav>
    </article>
  );
}
