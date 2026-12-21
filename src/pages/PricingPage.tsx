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
    group: "자산 연동 / 포트폴리오 / RA (QA 샌드박스)",
    rows: [
      { feature: "수동 입력 및 CSV 보유 자산 저장", basic: "최대 5종목", pro: "최대 50종목" },
      { feature: "집중도(HHI) 및 가중 평균 연 보수 잠식 진단", basic: "제공", pro: "제공", basicTone: "check", proTone: "check" },
      { feature: "RA 샌드박스 (위험 균형 / 레짐 연동 목표 비중 및 편차)", basic: "잠금 미리보기", pro: "전체 해금 (QA)", basicTone: "dash", proTone: "check" },
      { feature: "세금, 수수료 비교 리포트 및 시나리오 저장", basic: "미포함", pro: "순차 오픈 예정", basicTone: "dash" },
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
    q: "Pro 멤버십에서 종목 추천이나 매매 신호를 제공하나요?",
    a: [
      "제공하지 않습니다.",
      "나란은 금융 교육과 정보 비교 서비스로, 모든 기능은 구조 이해, 시뮬레이션, 리스크 및 비용 분석에만 집중합니다.",
    ],
  },
  {
    q: "마이데이터 계좌 연동과 로보어드바이저(RA)는 실제 연동인가요?",
    a: [
      "현재는 교육/QA 샌드박스 단계로 수동 입력 및 CSV만 지원합니다.",
      "실제 계좌 연동과 자문형 RA는 본인신용정보관리업(마이데이터), 투자자문업 등록, 코스콤 테스트베드 통과 후 진행됩니다.",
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
              <p>증권 구조 학습과 ETF/펀드 비교는 누구나 무료로 이용할 수 있습니다.</p>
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
                    모든 기능은 교육 및 정보 비교 목적이며 종목 추천을 포함하지 않습니다.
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
                    <p className="pr-plan-desc">W5 심화, 옵션 매도, 자산/RA 샌드박스</p>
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
