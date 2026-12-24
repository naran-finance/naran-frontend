import { useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import Icon from "../components/Icon";
import { TopicThreadView } from "../components/community/TopicThread";
import ProgressSamples from "../components/progress/ProgressSamples";
import { WakeMessage } from "../components/shell/WakeNotice";
import Accordion from "../components/ui/Accordion";
import CountUp from "../components/ui/CountUp";
import EmptyState from "../components/ui/EmptyState";
import IconTile from "../components/ui/IconTile";
import Modal from "../components/ui/Modal";
import Notice from "../components/ui/Notice";
import PageHead from "../components/ui/PageHead";
import ProgressBar from "../components/ui/ProgressBar";
import ProgressRing from "../components/ui/ProgressRing";
import Reveal from "../components/ui/Reveal";
import SectionHead from "../components/ui/SectionHead";
import Segmented from "../components/ui/Segmented";
import Spinner from "../components/ui/Spinner";
import StatTile, { StatTiles } from "../components/ui/StatTile";
import Tabs from "../components/ui/Tabs";
import Tag from "../components/ui/Tag";
import { CAT_TONES } from "../components/ui/tone";
import "../styles/styleguide.css";

const SURFACES = ["--bg", "--surface", "--surface-paper", "--surface-soft", "--border", "--border-strong"];
const TEXTS = ["--text", "--text-muted", "--text-faint", "--link", "--primary", "--good-text", "--warn-text", "--danger-text", "--up-text", "--down-text"];
const INKS = ["--ink", "--ink-soft", "--ink-track", "--ink-line", "--ink-line-strong"];
const TYPE: { name: string; size: string; weight: number; sample: string }[] = [
  { name: "--fs-display", size: "var(--fs-display)", weight: 800, sample: "하루 5문제로 배우는 금융" },
  { name: "--fs-title 30", size: "var(--fs-title)", weight: 800, sample: "화면 제목" },
  { name: "--fs-section 22", size: "var(--fs-section)", weight: 700, sample: "구역 제목" },
  { name: "--fs-lead 18", size: "var(--fs-lead)", weight: 400, sample: "제목 아래 한 줄 설명" },
  { name: "--fs-body 16", size: "var(--fs-body)", weight: 400, sample: "본문은 16px, 줄 간격 1.65로 읽어요." },
  { name: "--fs-small 14", size: "var(--fs-small)", weight: 400, sample: "보조 글자는 14px이에요." },
  { name: "--fs-caption 13", size: "var(--fs-caption)", weight: 400, sample: "가장 작은 글자는 13px이에요." },
];
const SPACES = [4, 8, 12, 16, 24, 32, 48, 64, 96];
const RADII = ["--r-1", "--r-2", "--r-ctl", "--r-3", "--r-4"];

function Block({ title, note, children }: { title: string; note?: string; children: ReactNode }) {
  return (
    <section className="section sg-block">
      <SectionHead title={title} lead={note} />
      {children}
    </section>
  );
}

const Swatch = ({ name }: { name: string }) => (
  <li><i style={{ background: `var(${name})` }} /><code>{name}</code></li>
);

/** 공용 부품을 한 번씩 놓아 보는 묶음. 흰 면과 먹색 면에 똑같이 넣어 본다. */
function Parts() {
  const [seg, setSeg] = useState("a");
  const [tab, setTab] = useState("one");
  return (
    <div className="sg-parts">
      <div className="btn-row">
        <button type="button" className="btn btn-primary">주 단추</button>
        <button type="button" className="btn btn-secondary">보조 단추</button>
        <button type="button" className="btn btn-secondary btn-small">작은 단추</button>
        <button type="button" className="btn btn-primary" disabled>쓸 수 없음</button>
        <a href="#top">링크</a>
      </div>
      <div className="btn-row">
        <Tag>분류</Tag><Tag tone="good">통과</Tag><Tag tone="warn">복습할 때</Tag><Tag tone="danger">틀림</Tag>
      </div>
      <Segmented label="보기 고르기" options={[{ value: "a", label: "전체" }, { value: "b", label: "안 푼 것" }, { value: "c", label: "틀린 것" }]} value={seg} onChange={setSeg} />
      <Tabs label="예시 탭" tabs={[{ value: "one", label: "문제 풀기" }, { value: "two", label: "오답 복습" }, { value: "three", label: "내 현황" }]} value={tab} onChange={setTab}>
        <p className="sg-note">고른 탭: {tab}</p>
      </Tabs>
      <div className="sg-row">
        <ProgressRing value={62} label="과정 진도">62%</ProgressRing>
        <ProgressRing value={3} max={5} label="오늘 푼 문제" tone="teal" size={56} stroke={6}>3/5</ProgressRing>
        <div className="sg-grow">
          <ProgressBar value={62} label="과정 진도" />
          <ProgressBar value={40} label="단원 진도" tone="plum" thin />
        </div>
      </div>
      <StatTiles>
        <StatTile label="개념" value={67} unit="개" note="기초부터 파생상품까지" countUp />
        <StatTile label="연속 학습" value={9} unit="일" />
        <StatTile label="정답률" value="82%" note="최근 30문제" />
      </StatTiles>
      <Notice>알림 상자예요. <a href="#top">링크</a>도 들어가요.</Notice>
    </div>
  );
}

/** 개발할 때만 여는 화면. 토큰과 공용 부품을 한곳에서 밝은 화면과 어두운 화면으로 확인한다. */
export default function StyleguidePage() {
  const [modal, setModal] = useState(false);
  return (
    <main className="page sg" id="top">
      <PageHead
        title="화면 부품 안내"
        lead="토큰과 공용 부품을 모아 둔 개발용 화면이에요. 머리글의 해와 달 단추로 밝은 화면과 어두운 화면을 바꿔 보세요."
        trail={[{ to: "/", label: "홈" }, { to: "/about", label: "서비스 안내" }]}
        actions={<Link className="btn btn-secondary" to="/">홈으로</Link>}
      />

      <Block title="색" note="화면별 CSS는 이 변수만 써요. 글자 색은 짝지어 둔 바탕 위에서 명암비 4.5를 넘어요.">
        <h3 className="sg-sub">바탕과 선</h3>
        <ul className="sg-swatches">{SURFACES.map(name => <Swatch key={name} name={name} />)}</ul>
        <h3 className="sg-sub">글자와 뜻</h3>
        <ul className="sg-swatches">{TEXTS.map(name => <Swatch key={name} name={name} />)}</ul>
        <h3 className="sg-sub">먹색 면</h3>
        <ul className="sg-swatches">{INKS.map(name => <Swatch key={name} name={name} />)}</ul>
        <h3 className="sg-sub">분류 색 여섯 쌍</h3>
        <ul className="sg-cats">
          {CAT_TONES.map(tone => (
            <li key={tone} className={`tone-${tone}`}>
              <span>가나다 123</span>
              <code>--cat-{tone}</code>
            </li>
          ))}
        </ul>
      </Block>

      <Block title="글자" note="제목은 클수록 자간을 좁혀요. 읽는 글은 한 줄 마흔 자 안쪽(--measure)으로 둬요.">
        <ul className="sg-type">
          {TYPE.map(item => (
            <li key={item.name}>
              <code>{item.name}</code>
              <span style={{ fontSize: item.size, fontWeight: item.weight, letterSpacing: item.weight >= 700 ? "var(--ls-title)" : undefined, lineHeight: 1.3 }}>{item.sample}</span>
            </li>
          ))}
        </ul>
      </Block>

      <Block title="간격과 모서리">
        <ul className="sg-spaces">{SPACES.map((size, index) => <li key={size}><i style={{ width: size }} /><code>--sp-{index + 1} {size}</code></li>)}</ul>
        <ul className="sg-radii">{RADII.map(name => <li key={name}><i style={{ borderRadius: `var(${name})` }} /><code>{name}</code></li>)}</ul>
      </Block>

      <Block title="공용 부품" note="같은 부품을 흰 면과 먹색 면(.ink)에 넣은 모습이에요.">
        <div className="sg-two">
          <div className="panel"><Parts /></div>
          <div className="panel ink"><Parts /></div>
        </div>
      </Block>

      <Block title="아이콘 타일과 목록">
        <div className="sg-row">
          {CAT_TONES.map((tone, index) => <IconTile key={tone} tone={tone} icon={(["book", "award", "target", "calendar", "fire", "chat"] as const)[index]} />)}
          <IconTile icon="doc" tone="plain" />
          <IconTile icon="seed" tone="moss" size={56} />
          <IconTile icon="repeat" tone="slate" size={36} />
        </div>
        <ul className="rows sg-gap">
          <li><IconTile icon="book" tone="moss" /><div><h3>증권: 돈을 댄 사람의 권리</h3><p>주식은 지분, 채권은 빌려준 돈</p></div><Link className="btn btn-secondary btn-small" to="/courses">배우기</Link></li>
          <li><IconTile icon="award" tone="plum" /><div><h3>투운사 문제 풀기</h3><p>오늘 12문제를 풀었어요.</p></div><Tag tone="good">목표 달성</Tag></li>
        </ul>
        <ul className="tiles sg-gap">
          <li><Link className="tile" to="/predict"><IconTile icon="target" tone="teal" /><h3>예측 챌린지</h3><p>가려진 차트의 다음 방향 맞히기</p></Link></li>
          <li><Link className="tile" to="/replay"><IconTile icon="replay" tone="ochre" /><h3>차트 복기</h3><p>지난 장면에서 판단과 근거 적어 보기</p></Link></li>
          <li><Link className="tile" to="/community"><IconTile icon="chat" tone="rose" /><h3>커뮤니티</h3><p>공부 기록과 질문 나누기</p></Link></li>
        </ul>
      </Block>

      <Block title="알림과 표">
        <div className="sg-stack">
          <Notice tone="good">저장했어요.</Notice>
          <Notice tone="warn" action={<button type="button" className="btn btn-secondary btn-small">다시 시도</button>}>연결이 느려요.</Notice>
          <Notice tone="danger">불러오지 못했어요.</Notice>
          <WakeMessage />
        </div>
        <div className="table-wrap sg-gap">
          <table className="table">
            <thead><tr><th>과목</th><th>푼 문제</th><th>정답률</th></tr></thead>
            <tbody>
              <tr><th>금융상품 및 세제</th><td>120</td><td>78%</td></tr>
              <tr><th>투자운용 및 전략</th><td>96</td><td>71%</td></tr>
            </tbody>
          </table>
        </div>
        <dl className="stats sg-gap">
          <div><dt>푼 문제</dt><dd>216</dd><dd>이번 달</dd></div>
          <div><dt>정답률</dt><dd className="is-good">74%</dd><dd>지난달보다 3%p 높아요</dd></div>
          <div><dt>숫자 올라가기</dt><dd><CountUp value={1280} /></dd><dd>CountUp</dd></div>
        </dl>
      </Block>

      <Block title="진도와 도토리" note="진도 띠, 레벨 고리, 12주 칸 그림, 배지예요. 아래 단추로 도토리를 얻었을 때의 한 줄과 축하 창을 띄워 볼 수 있어요.">
        <ProgressSamples />
      </Block>

      <Block title="빈 화면, 펼치는 목록, 묻는 창">
        <div className="sg-two">
          <EmptyState title="아직 기록이 없어요" action={<Link className="btn btn-primary" to="/today">오늘의 문제 풀기</Link>}>
            문제를 풀면 여기에 차곡차곡 쌓여요.
          </EmptyState>
          <div>
            <Accordion items={[
              { title: "정말 무료인가요?", body: <p>네. 베타 동안에는 모든 기능을 무료로 써요.</p>, open: true },
              { title: "기록은 어디에 남나요?", body: <p>가입하지 않으면 지금 쓰는 브라우저에만 남아요.</p> },
            ]} />
            <div className="btn-row sg-gap">
              <button type="button" className="btn btn-secondary" onClick={() => setModal(true)}>묻는 창 열기</button>
              <span className="sg-note"><Spinner /> 불러오는 표시</span>
            </div>
          </div>
        </div>
        <Reveal className="panel sg-gap">스크롤해서 보일 때 한 번 떠오르는 상자예요(Reveal).</Reveal>
      </Block>

      <Block title="배우는 화면의 질문 칸" note="개념, 용어, 투운사 문항 화면에 끼워 넣는 부품이에요(TopicThread). 글이 있을 때와 아직 없을 때의 모습이에요.">
        <div className="sg-two">
          <div>
            <TopicThreadView type="TERM" topicKey="etf" label="ETF" heading="h3" summary={{
              total: 12,
              recent: [
                { id: "sample-1", title: "ETF 총보수는 언제 빠져나가나요", commentCount: 3, createdAt: "2026-12-21T02:10:00Z" },
                { id: "sample-2", title: "괴리율과 추적오차가 어떻게 다른지 헷갈려요", commentCount: 1, createdAt: "2026-12-18T09:40:00Z" },
                { id: "sample-3", title: "분배금을 받으면 기준가는 왜 내려가나요", commentCount: 0, createdAt: "2026-12-11T12:00:00Z" },
              ],
            }} />
          </div>
          <div>
            <TopicThreadView type="CONCEPT" topicKey="bond-basics" label="채권의 기본" heading="h3" summary={{ total: 0, recent: [] }} />
          </div>
        </div>
      </Block>

      {modal && (
        <Modal labelledBy="sg-modal-title" onClose={() => setModal(false)}>
          <form method="dialog" onSubmit={() => setModal(false)}>
            <h2 id="sg-modal-title">기록을 지울까요?</h2>
            <p>지운 기록은 되돌릴 수 없어요.</p>
            <div className="modal-actions">
              <button type="submit" className="btn btn-primary">지우기</button>
              <button type="button" className="btn btn-secondary" onClick={() => setModal(false)}>그만두기</button>
            </div>
          </form>
        </Modal>
      )}
      <p className="page-note"><Icon name="alert" size={16} /> 이 화면은 개발할 때와 캡처용 빌드에서만 열려요.</p>
    </main>
  );
}
