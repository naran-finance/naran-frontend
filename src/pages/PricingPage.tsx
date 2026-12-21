import { Link } from "react-router-dom";
import Header from "../components/Header";
import SiteFooter from "../components/SiteFooter";
import Mascot from "../components/platform/Mascot";
import { useMembership } from "../context/MembershipContext";
import { PRO_UNLOCK_XP } from "../content/securitiesAcademy";
import "../styles/pricing.css";

type CellTone = "check" | "accent" | "dash";

type MatrixGroup = {
  group: string;
  rows: {
    feature: string;
    free: string;
    pro: string;
    edu: string;
    freeTone?: CellTone;
    proTone?: CellTone;
    eduTone?: CellTone;
  }[];
};

const FREE_FEATURES = [
  "국내외 증권 지표 및 ETF/펀드 최대 4종 보수 비교",
  "247개 금융 용어 사전 및 증권 아카데미 W1-W4",
  "양방향 커뮤니티 게시판 및 대화방 전체 개방",
  "차트 작도 랩 3회 무료 체험 (회원 기준)",
  "예측 편향 실험 (오를까요? 예측 챌린지)",
  "Zero-Upload 브라우저 로컬 저장 자산 계산기",
];

const PRO_FEATURES = [
  "차트 작도 랩 무제한 실행 및 과거 유사 패턴 검증",
  "위험 균형(역변동성) 및 레짐 연동 이론 모델 비교표",
  "전략 스튜디오 OOS 표본 외 검증 및 JSON/Python 스펙 내보내기",
  "개인 편향 및 보수, 거래 비용 요약 리포트 (순차 오픈)",
  "W5 거래소, 청산 심화 트랙 및 옵션 매도 시뮬레이터 즉시 해금",
];

const EDU_FEATURES = [
  "대학 동아리, 금융 교육, 크리에이터용 커리큘럼 연계",
  "시뮬레이터 및 차트 작도 랩 그룹 대량 체험 지원",
  "그룹 워크숍용 편향 및 비용 비교 리포트 구성",
  "수업 및 스터디 목적에 맞춘 데이터 출처, 산식 안내",
  "비상업 학회, 강의 및 파일럿 운영 조건 개별 협의",
];

const MATRIX_GROUPS: MatrixGroup[] = [
  {
    group: "시장 데이터 및 상품 비교",
    rows: [
      { feature: "국내외 증권 지표, 거래대금 및 보수 비교", free: "제공", pro: "제공", edu: "제공", freeTone: "check", proTone: "check", eduTone: "check" },
      { feature: "ETF/펀드 검색 및 최대 4종 비교함", free: "제공", pro: "제공", edu: "제공", freeTone: "check", proTone: "check", eduTone: "check" },
      { feature: "Quant Lab 시장 레짐 경보 및 PSI/KS 드리프트", free: "요약 조회", pro: "전체 조회", edu: "워크숍 조회", freeTone: "check", proTone: "check", eduTone: "check" },
    ],
  },
  {
    group: "학습, 편향 실험 및 시뮬레이션",
    rows: [
      { feature: "247개 금융 용어 사전 및 증권 아카데미 W1-W4", free: "제공", pro: "제공", edu: "커리큘럼 연계", freeTone: "check", proTone: "check", eduTone: "check" },
      { feature: "예측 편향 실험 (오를까요? 예측 챌린지)", free: "제공", pro: "제공", edu: "그룹 실습 지원", freeTone: "check", proTone: "check", eduTone: "check" },
      { feature: "W5 거래소, 청산, KRX/NXT 심화 및 옵션 매도 시뮬레이터", free: "300 XP 달성 시", pro: "즉시 제공", edu: "즉시 제공", proTone: "check", eduTone: "check" },
    ],
  },
  {
    group: "차트 작도 및 전략 연구 도구",
    rows: [
      { feature: "차트 작도 랩 (빗각, 피보나치, 유사 패턴 Top 3)", free: "회원 3회 체험", pro: "무제한 실행", edu: "대량 체험 지원", proTone: "accent", eduTone: "check" },
      { feature: "전략 스튜디오 OOS 표본 외 검증 및 Python/JSON 내보내기", free: "기본 실행", pro: "전체 검증 및 내보내기", edu: "강의용 스펙 제공", proTone: "accent", eduTone: "check" },
      { feature: "개인 편향 및 보수, 거래 비용 요약 리포트", free: "기본 지표", pro: "요약 리포트 (순차 오픈)", edu: "그룹 워크숍 리포트", proTone: "accent", eduTone: "check" },
    ],
  },
  {
    group: "Zero-Upload 자산 배분 및 이론 모델 비교",
    rows: [
      { feature: "브라우저 로컬 저장 (서버 미전송) 비중, HHI, 보수 잠식 계산기", free: "제공", pro: "제공", edu: "제공", freeTone: "check", proTone: "check", eduTone: "check" },
      { feature: "위험 균형 및 레짐 연동 이론 모델 비교표", free: "잠금 미리보기", pro: "전체 해금 (QA)", edu: "교육용 전체 해금", freeTone: "dash", proTone: "check", eduTone: "check" },
      { feature: "수동 입력 및 CSV 보유 자산 계정 DB 저장 (선택)", free: "최대 5종목", pro: "최대 50종목", edu: "파일럿 협의" },
    ],
  },
  {
    group: "커뮤니티 및 규제 안전선 (전 플랜 공통)",
    rows: [
      { feature: "양방향 커뮤니티 게시판 및 대화방", free: "무료 전체 개방", pro: "무료 전체 개방", edu: "무료 전체 개방", freeTone: "check", proTone: "check", eduTone: "check" },
      { feature: "유료 전용 소통방 및 비공개 리딩방", free: "미운영", pro: "미운영", edu: "미운영", freeTone: "dash", proTone: "dash", eduTone: "dash" },
      { feature: "개별 종목 추천, 투자자문, 실계좌 자동매매, 마이데이터 연동", free: "미제공", pro: "미제공", edu: "미제공", freeTone: "dash", proTone: "dash", eduTone: "dash" },
    ],
  },
];

const FAQS: { q: string; a: string[] }[] = [
  {
    q: "지금 Pro 연구 도구를 켜면 결제가 진행되나요?",
    a: [
      "아닙니다. 현재는 실결제 PG 연동 전 베타 기간으로 과금이 이루어지지 않습니다.",
      "학습 마일스톤(300 XP)을 달성하거나 화면의 미리보기 토글로 Pro 연구 도구를 무료로 체험할 수 있으며, 추후 정식 PG 구독 도입 시에는 요금과 적용 일정을 사전에 안내하고 별도 동의를 받은 뒤에만 전환됩니다.",
    ],
  },
  {
    q: "Pro 연구 도구의 기능 범위는 어디까지인가요?",
    a: [
      "Pro 범위는 차트 작도 무제한 검증, 위험 균형 및 레짐 이론 모델 비교표, 전략 스튜디오 OOS 검증 및 코드/스펙 내보내기, 편향 및 비용 요약 리포트 등 순수 교육과 연구 도구에 한정됩니다.",
      "개별 종목 추천, 매매 시점 신호, 1:1 투자자문, 실계좌 자동매매는 제공하지 않습니다.",
    ],
  },
  {
    q: "유료 회원 전용 대화방이나 리딩방이 있나요?",
    a: [
      "없습니다. 커뮤니티 게시판과 대화방은 등급과 관계없이 무료 회원 전체에 개방되어 있으며, 유료 전용 소통방이나 비공개 리딩방은 운영하지 않습니다.",
    ],
  },
  {
    q: "자산 계산기(/wealth)의 Zero-Upload 원칙은 무엇인가요?",
    a: [
      "자산 배분 이론 모델 비교 계산기는 브라우저 로컬 저장(서버 미전송)을 기본값으로 동작해 로그인 없이도 비중, 집중도(HHI), 보수 잠식, 균등 배분 비교를 계산합니다.",
      "본인신용정보관리업(마이데이터) 허가, 투자자문업/일임업 등록, 코스콤 로보어드바이저 테스트베드 미통과 단계로 실제 계좌 연동과 자동매매는 제공하지 않습니다.",
    ],
  },
  {
    q: "대학 동아리, 금융 교육 기관, 크리에이터 제휴는 어떻게 신청하나요?",
    a: [
      "Edu / 팀 파일럿 카드의 문의 버튼을 통해 서비스 소개 하단 접수 양식(/about#contact)에 소속, 예상 인원, 희망 커리큘럼을 남겨 주시면 확인 후 답변드립니다.",
    ],
  },
];

function CheckBadge() {
  return (
    <span className="pr-feat-icon" aria-hidden="true">
      <svg viewBox="0 0 16 16" width="11" height="11" fill="none">
        <path d="M3.5 8.2L6.6 11.2L12.5 4.8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </span>
  );
}

/** 나란 멤버십 (/pricing) — 3단계 상업화 사다리(Free / Pro 연구 도구 / Edu 팀 파일럿). */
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
              <h1>기초 학습은 무료로, 연구 검증 도구는 단계별로</h1>
              <p>
                나란은 감으로 매매하기 전에 가설, 편향, 비용을 먼저 점검하는 순수 교육 및 연구 실험실입니다. 커뮤니티와 대화방은 모든 회원에게 무료로 열려 있습니다.
              </p>
              <p>
                현재는 실결제 연동 전 베타 기간으로, 학습 마일스톤(<strong>{PRO_UNLOCK_XP} XP</strong>)을 달성하거나 미리보기를 켜 Pro 연구 도구를 바로 체험할 수 있습니다.
              </p>
            </div>
            <Mascot pose="portfolio" width={76} />
          </div>

          <div className="pr-xp-pane" aria-label="내 베타 멤버십 상태">
            <div className="pr-xp-row">
              <span>현재 권한 상태</span>
              <span className={`pr-tag ${hasProAccess ? "is-good" : ""}`}>
                {hasProAccess ? (xpUnlockedPro ? "300 XP 해금" : "PRO 베타 활성") : "FREE (무료 기본)"}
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
                {plan === "PRO_DEMO" ? "Pro 베타 미리보기 끄기" : "Pro 베타 미리보기 켜기"}
              </button>
              <Link to="/academy" className="pr-btn">아카데미 이동</Link>
              <Link to="/chart-lab" className="pr-btn">차트 작도 랩</Link>
            </div>
          </div>
        </section>

        <section className="pr-cards-section" aria-label="3단계 멤버십 가치 사다리">
          <div className="pr-cards-grid">
            <article className="pr-card">
              <div className="pr-card-head">
                <div className="pr-card-title-row">
                  <h2>Free</h2>
                  <div className="pr-card-badges">
                    <span className="pr-tag">무료 기본</span>
                  </div>
                </div>
                <p className="pr-card-sub">증권 기본기 학습, 상품 비교, 커뮤니티 전체 개방</p>
                <div className="pr-card-price-row">
                  <span className="pr-card-price">0원</span>
                  <span className="pr-card-price-unit">/ 상시 무료</span>
                </div>
              </div>
              <ul className="pr-feature-list">
                {FREE_FEATURES.map(item => (
                  <li key={item}>
                    <CheckBadge />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <div className="pr-card-foot">
                <Link to="/academy" className="pr-btn pr-btn-block">무료 기본 시작하기</Link>
                <p className="pr-card-foot-hint">로그인 없이 비교함, 아카데미, 로컬 자산 계산기 이용 가능</p>
              </div>
            </article>

            <article className="pr-card is-recommended">
              <div className="pr-card-head">
                <div className="pr-card-title-row">
                  <h2>Pro 연구 도구</h2>
                  <div className="pr-card-badges">
                    <span className="pr-tag is-accent">추천</span>
                    <span className="pr-tag is-good">베타 무료</span>
                  </div>
                </div>
                <p className="pr-card-sub">가설 검증, 표본 외 백테스트, 비용 분석에 집중하는 도구형 플랜</p>
                <div className="pr-card-price-row">
                  <span className="pr-card-price">베타 0원</span>
                  <span className="pr-card-price-unit">/ 추후 도구형 구독 준비 중</span>
                </div>
              </div>
              <div className="pr-pg-note">
                <strong>정직한 결제 안내:</strong> 현재 실결제 PG 연동 전으로 전액 무료 체험 중입니다. 추후 정식 구독 전환 시 요금과 개시 일정을 사전 공지하며 별도 동의 후에만 결제됩니다.
              </div>
              <ul className="pr-feature-list">
                {PRO_FEATURES.map(item => (
                  <li key={item}>
                    <CheckBadge />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <div className="pr-card-foot">
                <button type="button" className="pr-btn is-primary pr-btn-block" onClick={toggleProDemo}>
                  {plan === "PRO_DEMO" ? "Pro 베타 미리보기 끄기" : "Pro 베타 무료 체험 켜기"}
                </button>
                <p className="pr-card-foot-hint">300 XP 달성 또는 버튼 클릭으로 즉시 심화 도구 활성화</p>
              </div>
            </article>

            <article className="pr-card">
              <div className="pr-card-head">
                <div className="pr-card-title-row">
                  <h2>Edu / 팀 파일럿</h2>
                  <div className="pr-card-badges">
                    <span className="pr-tag">대학 동아리, 교육, 크리에이터</span>
                  </div>
                </div>
                <p className="pr-card-sub">강의, 학회 스터디, 워크숍을 위한 그룹 실습 및 제휴 플랜</p>
                <div className="pr-card-price-row">
                  <span className="pr-card-price">별도 협의</span>
                  <span className="pr-card-price-unit">/ 파일럿 운영</span>
                </div>
              </div>
              <ul className="pr-feature-list">
                {EDU_FEATURES.map(item => (
                  <li key={item}>
                    <CheckBadge />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
              <div className="pr-card-foot">
                <Link to="/about#contact" className="pr-btn pr-btn-block">도입 및 제휴 문의하기</Link>
                <p className="pr-card-foot-hint">대학 동아리, 금융 교육 기관, 크리에이터 협업 접수</p>
              </div>
            </article>
          </div>

          <div className="pr-boundary-strip" aria-label="규제 안전선 및 개방 원칙">
            <div className="pr-boundary-item">
              <strong>커뮤니티와 대화방 무료 전체 개방</strong>
              <p>모든 게시판과 대화방은 등급 구분 없이 무료로 개방되며, 유료 회원 전용 소통방이나 비공개 리딩방은 운영하지 않습니다.</p>
            </div>
            <div className="pr-boundary-item">
              <strong>종목 추천, 자문, 자동매매 미제공</strong>
              <p>Pro 연구 도구와 파일럿을 포함한 모든 기능은 교육과 검증 도구에만 한정되며, 개별 종목 추천, 투자자문, 실계좌 자동매매는 제공하지 않습니다.</p>
            </div>
            <div className="pr-boundary-item">
              <strong>Zero-Upload 기본 및 마이데이터 미연동</strong>
              <p>자산 계산기는 브라우저 로컬 저장이 기본이며, 마이데이터 허가 전까지 실제 금융기관 계좌 연동은 제공하지 않습니다.</p>
            </div>
          </div>
        </section>

        <section className="pr-matrix-panel" aria-label="플랜별 기능 비교 매트릭스">
          <div className="pr-matrix-head-bar">
            <h2>플랜별 제공 범위 상세 비교</h2>
            <p>모든 유료 전환 계획은 순수 교육 및 분석 도구 사용권에만 적용됩니다.</p>
          </div>
          <div className="pr-matrix-wrap">
            <table className="pr-matrix">
              <thead>
                <tr>
                  <th scope="col">
                    <span style={{ fontSize: "12px", fontWeight: 700, color: "var(--text-faint)" }}>기능 항목</span>
                    <p className="pr-plan-desc" style={{ marginTop: "6px" }}>
                      추천, 자문, 매매 신호, 실계좌 연동 없이 가설 검증과 비용 비교 도구만 제공합니다.
                    </p>
                  </th>
                  <th scope="col" className="pr-col-free">
                    <div className="pr-plan-head">
                      <div className="pr-plan-title">
                        <span>Free</span>
                        <span className="pr-tag">기본</span>
                      </div>
                      <div className="pr-plan-price">0원 <small>/ 상시 무료</small></div>
                      <p className="pr-plan-desc">증권/ETF 비교, 커뮤니티 개방, 작도 3회</p>
                    </div>
                  </th>
                  <th scope="col" className="pr-col-pro">
                    <div className="pr-plan-head">
                      <div className="pr-plan-title">
                        <span>Pro 연구 도구</span>
                        <span className="pr-tag is-accent">베타 무료</span>
                      </div>
                      <div className="pr-plan-price">0원 <small>/ 정식 PG 준비</small></div>
                      <p className="pr-plan-desc">무제한 작도, OOS 검증, 이론 모델 비교</p>
                    </div>
                  </th>
                  <th scope="col" className="pr-col-edu">
                    <div className="pr-plan-head">
                      <div className="pr-plan-title">
                        <span>Edu / 팀 파일럿</span>
                        <span className="pr-tag">협의</span>
                      </div>
                      <div className="pr-plan-price">파일럿 <small>/ 기관 제휴</small></div>
                      <p className="pr-plan-desc">동아리, 금융 교육, 워크숍 리포트</p>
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
          </div>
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
            <h2>도입 문의 및 도구 바로가기</h2>
            <p>
              대학 금융 동아리, 교육 커리큘럼 연계, 크리에이터 워크숍 및 광고 스폰서십 문의는 서비스 소개 하단 접수 양식에서 남기실 수 있습니다.
            </p>
            <div className="pr-links">
              <Link to="/about#contact" className="pr-btn is-primary">제휴 및 파일럿 문의</Link>
              <Link to="/chart-lab" className="pr-btn">차트 작도 랩</Link>
              <Link to="/studio" className="pr-btn">전략 스튜디오</Link>
              <Link to="/wealth" className="pr-btn">Zero-Upload 자산 계산기</Link>
              <Link to="/predict" className="pr-btn">예측 편향 실험</Link>
              <Link to="/community" className="pr-btn">커뮤니티 라운지</Link>
            </div>
          </aside>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

function toneClass(tone?: CellTone): string {
  if (tone === "check") return "pr-check";
  if (tone === "accent") return "pr-accent";
  if (tone === "dash") return "pr-dash";
  return "";
}

function FragmentGroup({ group }: { group: MatrixGroup }) {
  return (
    <>
      <tr className="pr-group-row">
        <th colSpan={4}>{group.group}</th>
      </tr>
      {group.rows.map(row => (
        <tr key={row.feature}>
          <th scope="row" className="pr-feat">{row.feature}</th>
          <td>
            <span className={toneClass(row.freeTone)}>{row.free}</span>
          </td>
          <td className="is-pro-col">
            <span className={toneClass(row.proTone)}>{row.pro}</span>
          </td>
          <td>
            <span className={toneClass(row.eduTone)}>{row.edu}</span>
          </td>
        </tr>
      ))}
    </>
  );
}
