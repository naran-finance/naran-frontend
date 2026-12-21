import { Link } from "react-router-dom";
import Header from "../components/Header";
import SiteFooter from "../components/SiteFooter";
import Mascot from "../components/platform/Mascot";
import { useMembership } from "../context/MembershipContext";
import { PRO_UNLOCK_XP } from "../content/securitiesAcademy";
import "../styles/pricing.css";

type MatrixGroup = {
  group: string;
  rows: { feature: string; basic: string; pro: string; basicTone?: "check" | "dash"; proTone?: "check" | "dash" }[];
};

const MATRIX_GROUPS: MatrixGroup[] = [
  {
    group: "시장 / 데이터",
    rows: [
      { feature: "국내외 주식 지표, 거래대금 및 보수 비교", basic: "제공", pro: "제공", basicTone: "check", proTone: "check" },
      { feature: "ETF/펀드 검색 및 최대 4종 비교함", basic: "제공", pro: "제공", basicTone: "check", proTone: "check" },
      { feature: "Quant Lab 시장 레짐 경보 및 PSI/KS 드리프트", basic: "요약 조회", pro: "전체 조회", basicTone: "check", proTone: "check" },
    ],
  },
  {
    group: "학습 / 시뮬레이션",
    rows: [
      { feature: "247개 금융 용어 사전, 질문형 검색, 확인 문제", basic: "제공", pro: "제공", basicTone: "check", proTone: "check" },
      { feature: "증권 아카데미 W1-W4 (규제, ETF, 선물, 옵션 매수)", basic: "제공", pro: "제공", basicTone: "check", proTone: "check" },
      { feature: "KOSPI 200 선물 및 레버리지 10일 시뮬레이션", basic: "제공", pro: "제공", basicTone: "check", proTone: "check" },
      { feature: "W5 거래소, 청산, T+2 결제, KRX/NXT 심화 트랙", basic: "300 XP 달성 시", pro: "즉시 제공", proTone: "check" },
      { feature: "옵션 매도(Sell) 무제한 손실 Payoff 시뮬레이터", basic: "300 XP 달성 시", pro: "즉시 제공", proTone: "check" },
    ],
  },
  {
    group: "자산 연동 / 이론 모델 비교 (QA 샌드박스)",
    rows: [
      { feature: "브라우저 로컬 저장 (서버 미전송) 비중, HHI, 보수, 균등 배분 비교", basic: "제공", pro: "제공", basicTone: "check", proTone: "check" },
      { feature: "수동 입력 및 CSV 보유 자산 서버 DB 저장 (선택)", basic: "최대 5종목", pro: "최대 50종목" },
      { feature: "이론 모델 비교 계산기 (위험 균형 / 레짐 연동 참고 비중 비교)", basic: "잠금 미리보기", pro: "전체 해금 (QA)", basicTone: "dash", proTone: "check" },
      { feature: "세금, 수수료 비교 리포트 및 시나리오 저장", basic: "미포함", pro: "순차 오픈 예정", basicTone: "dash" },
    ],
  },
  {
    group: "커뮤니티 / 소통 및 제공 범위 경계",
    rows: [
      { feature: "양방향 커뮤니티 게시판 및 대화방", basic: "무료 전체 개방", pro: "무료 전체 개방", basicTone: "check", proTone: "check" },
      { feature: "유료 전용 소통방 / 비공개 리딩방", basic: "미운영", pro: "미운영", basicTone: "dash", proTone: "dash" },
      { feature: "개별 종목 추천, 실계좌 자동매매, 마이데이터 계좌 연동", basic: "미제공", pro: "미제공", basicTone: "dash", proTone: "dash" },
    ],
  },
];

const FAQS: { q: string; a: string[] }[] = [
  {
    q: "유료 결제가 바로 진행되나요?",
    a: [
      "아닙니다. 현재는 베타 운영 기간으로 실결제를 받지 않습니다.",
      "무료 학습으로 300 XP를 모으거나 로컬 QA 환경에서 티어를 전환해 심화 기능을 확인할 수 있습니다.",
    ],
  },
  {
    q: "Pro 베타 멤버십의 기능 범위는 어디까지인가요?",
    a: [
      "Pro(베타) 기능 범위는 순수 교육 콘텐츠와 도구(전략/작도 시뮬레이터, 비교/이론 계산기)에만 한정됩니다.",
      "개별 종목 추천, 매매 신호, 실계좌 자동매매, 개인 맞춤 투자자문은 제공하지 않습니다.",
    ],
  },
  {
    q: "유료 회원 전용 대화방이나 커뮤니티가 있나요?",
    a: [
      "없습니다. 양방향 커뮤니티와 대화방은 무료 회원 전체에 개방되어 있으며 유료 전용 소통방이나 리딩방은 운영하지 않습니다.",
    ],
  },
  {
    q: "마이데이터 계좌 연동과 로보어드바이저(RA)는 실제 연동인가요?",
    a: [
      "현재는 브라우저 로컬 저장(서버 미전송 기본)과 선택형 수동/CSV 입력만 지원하는 교육/QA 샌드박스 단계입니다.",
      "본인신용정보관리업(마이데이터) 허가, 투자자문업/일임업 등록, 코스콤 로보어드바이저 테스트베드 미통과 상태로 실제 계좌 연동, 자문형 RA, 자동매매는 제공하지 않습니다.",
    ],
  },
  {
    q: "학교, 동아리, 기업 교육 도입이나 제휴 문의는 어디로 하나요?",
    a: [
      "서비스 소개 하단 문의/건의 양식으로 남겨 주시면 확인 후 답변드리겠습니다.",
    ],
  },
];

/** 나란 멤버십 (/pricing) — 둥근 카드형 대신 단일 헤어라인 비교 매트릭스. */
export default function PricingPage() {
  const { plan, xp, xpUnlockedPro, hasProAccess, toggleProDemo } = useMembership();
  const xpPct = Math.min(100, Math.round((xp / PRO_UNLOCK_XP) * 100));

  return (
    <div className="app-page pr-shell">
      <Header />
      <main className="pr-body">
        <section className="pr-top">
          <div className="pr-intro">
            <div className="pr-intro-copy">
              <p className="pr-kicker">MEMBERSHIP</p>
              <h1>기초는 무료로, 심화 검증은 단계별로</h1>
              <p>
                Pro(베타) 범위는 순수 교육 콘텐츠와 도구(전략/작도 시뮬레이터, 비교/이론 계산기)에 한정되며, 커뮤니티와 대화방은 무료 회원 전체에 개방됩니다.
              </p>
              <p>
                베타 기간에는 학습 마일스톤(<strong>{PRO_UNLOCK_XP} XP</strong>)을 달성하거나 미리보기를 켜 심화 트랙을 바로 열어 볼 수 있습니다.
              </p>
            </div>
            <Mascot pose="portfolio" width={72} />
          </div>

          <div className="pr-xp-pane" aria-label="내 베타 멤버십 상태">
            <div className="pr-xp-row">
              <span>현재 권한 상태</span>
              <span className={`pr-tag ${hasProAccess ? "is-good" : ""}`}>
                {hasProAccess ? (xpUnlockedPro ? "300 XP 해금" : "PRO 베타 활성") : "BASIC (무료)"}
              </span>
            </div>
            <div className="pr-xp-row">
              <span>학습 마일스톤</span>
              <strong>{xp} / {PRO_UNLOCK_XP} XP ({xpPct}%)</strong>
            </div>
            <div className="pr-track" role="progressbar" aria-valuenow={xpPct} aria-valuemin={0} aria-valuemax={100}>
              <i style={{ width: `${xpPct}%` }} />
            </div>
            <div className="pr-xp-actions">
              <button type="button" className="pr-btn is-primary" onClick={toggleProDemo}>
                {plan === "PRO_DEMO" ? "심화 미리보기 끄기" : "베타 심화 미리보기"}
              </button>
              <Link to="/academy" className="pr-btn">아카데미로 이동</Link>
            </div>
          </div>
        </section>

        <section className="pr-matrix-wrap" aria-label="플랜별 기능 비교 매트릭스">
          <table className="pr-matrix">
            <thead>
              <tr>
                <th scope="col">
                  <span style={{ fontSize: "12px", fontWeight: 700, color: "var(--text-faint)" }}>기능 항목</span>
                  <p className="pr-plan-desc" style={{ marginTop: "6px" }}>
                    Pro(베타)는 순수 교육 도구(시뮬레이터, 비교/이론 계산기)에만 한정됩니다. 개별 종목 추천, 실계좌 자동매매, 마이데이터 연동은 미제공입니다.
                  </p>
                </th>
                <th scope="col" className="pr-col-basic">
                  <div className="pr-plan-head">
                    <div className="pr-plan-title">
                      <span>Basic</span>
                      <span className="pr-tag">기본</span>
                    </div>
                    <div className="pr-plan-price">0원 <small>/ 상시 무료</small></div>
                    <p className="pr-plan-desc">기초 증권 학습, 용어 사전, ETF 비교</p>
                    <div>
                      <Link to="/academy" className="pr-btn">무료 학습 시작</Link>
                    </div>
                  </div>
                </th>
                <th scope="col" className="pr-col-pro">
                  <div className="pr-plan-head">
                    <div className="pr-plan-title">
                      <span>Pro 베타</span>
                      <span className="pr-tag is-accent">심화</span>
                    </div>
                    <div className="pr-plan-price">출시 예정 <small>/ 베타 무료</small></div>
                    <p className="pr-plan-desc">W5 심화, 옵션 매도, 이론 비교 계산기 (추천/자문 없음)</p>
                    <div>
                      <button type="button" className="pr-btn is-primary" onClick={toggleProDemo}>
                        {plan === "PRO_DEMO" ? "미리보기 끄기" : "미리보기 켜기"}
                      </button>
                    </div>
                  </div>
                </th>
              </tr>
            </thead>
            <tbody>
              {MATRIX_GROUPS.map(group => (
                <FragmentGroup key={group.group} group={group} />
              ))}
            </tbody>
          </table>
        </section>

        <section className="pr-bottom">
          <div className="pr-faq-pane">
            <h2>자주 묻는 질문</h2>
            {FAQS.map((item, idx) => (
              <details key={item.q} className="pr-faq-item" open={idx === 0}>
                <summary>{item.q}</summary>
                <div className="pr-faq-body">
                  {item.a.map(line => (
                    <p key={line}>{line}</p>
                  ))}
                </div>
              </details>
            ))}
          </div>
          <aside className="pr-contact-pane">
            <h2>도입 및 제휴 안내</h2>
            <p>
              금융 교육 동아리, 학교/기관 강의 연계, 데이터 협업 및 광고 문의는 서비스 소개 하단 접수 양식에서 바로 남기실 수 있습니다.
            </p>
            <div className="pr-links">
              <Link to="/about#contact" className="pr-btn">문의/제휴 남기기</Link>
              <Link to="/wealth" className="pr-btn">자산/RA 샌드박스</Link>
              <Link to="/quant" className="pr-btn">Quant Lab</Link>
            </div>
          </aside>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

function FragmentGroup({ group }: { group: MatrixGroup }) {
  return (
    <>
      <tr className="pr-group-row">
        <th colSpan={3}>{group.group}</th>
      </tr>
      {group.rows.map(row => (
        <tr key={row.feature}>
          <th scope="row" className="pr-feat">{row.feature}</th>
          <td>
            <span className={row.basicTone === "check" ? "pr-check" : row.basicTone === "dash" ? "pr-dash" : ""}>
              {row.basic}
            </span>
          </td>
          <td className="is-pro-col">
            <span className={row.proTone === "check" ? "pr-check" : row.proTone === "dash" ? "pr-dash" : ""}>
              {row.pro}
            </span>
          </td>
        </tr>
      ))}
    </>
  );
}
