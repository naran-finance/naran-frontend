import { useEffect, useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import Header from "../../components/Header";
import SiteFooter from "../../components/SiteFooter";
import AdSlot from "../../components/platform/AdSlot";
import { api, ApiError } from "../../api/client";
import Shell from "../../components/platform/Shell";
import Mascot from "../../components/platform/Mascot";
import { findGuide, GUIDES } from "../../content/guides";

export function GuideListPage() {
  return (
    <Shell>
      <div className="list-head guide-head">
        <Mascot pose="reading" />
        <h1>가이드</h1>
        <p>상품을 고르기 전에 알아 두면 좋은 구조와 비용 이야기</p>
      </div>
      <div className="guide-cards wide">
        {GUIDES.map((g) => (
          <Link key={g.slug} to={`/guide/${g.slug}`} className="guide-card">
            <span className="guide-tag">{g.tag}</span>
            <h3>{g.title}</h3>
            <p>{g.lead}</p>
            <small>{g.minutes}분 읽기</small>
          </Link>
        ))}
      </div>
    </Shell>
  );
}

export function GuideArticlePage() {
  const { slug } = useParams();
  const guide = findGuide(slug);
  useEffect(() => {
    if (guide) document.title = `${guide.title} | 나란 가이드`;
    return () => {
      document.title = "나란";
    };
  }, [guide]);

  if (!guide) {
    return (
      <Shell>
        <div className="empty">
          <p>찾는 글이 없습니다.</p>
          <Link to="/guide" className="text-btn">
            가이드 목록으로
          </Link>
        </div>
      </Shell>
    );
  }

  const idx = GUIDES.indexOf(guide);
  const next = GUIDES[(idx + 1) % GUIDES.length];

  return (
    <Shell>
      <article className="article">
        <span className="guide-tag">{guide.tag}</span>
        <h1>{guide.title}</h1>
        <p className="lead">{guide.lead}</p>
        {guide.body.map((b, i) => (
          <section key={i}>
            {b.h && <h2>{b.h}</h2>}
            <p>{b.p}</p>
          </section>
        ))}
        {guide.related && (
          <Link to={guide.related.to} className="solid-btn inline">
            {guide.related.label} →
          </Link>
        )}
      </article>
      <AdSlot id="article-bottom" />
      <Link to={`/guide/${next.slug}`} className="next-article">
        <small>다음 글</small>
        <b>{next.title}</b>
      </Link>
    </Shell>
  );
}

const ABOUT_PILLARS: { badge: string; title: string; body: string }[] = [
  {
    badge: "핵심 역할",
    title: "증권 기본기 +@ 투자 실험실",
    body: "국내외 증권 구조, 247개 금융 용어, 파생상품 손익 시뮬레이션과 함께 ETF/펀드의 보수, 규모, 거래대금을 같은 기준일 숫자로 비교합니다. 여기에 차트 작도 검증, 전략 스튜디오 OOS 표본 외 검증, 예측 편향 실험을 더해 감이 아니라 근거로 가설을 확인하도록 돕습니다.",
  },
  {
    badge: "규제 안전선",
    title: "하지 않는 일",
    body: "특정 종목이나 금융상품의 매수, 매도를 권유하지 않습니다. 개별 투자자문, 일임, 주문 중개, 실계좌 자동매매, 마이데이터 계좌 연동을 제공하지 않으며 유료 회원 전용 소통방이나 비공개 리딩방도 운영하지 않습니다.",
  },
  {
    badge: "데이터 정직성",
    title: "출처 투명성과 Zero-Upload 원칙",
    body: "화면의 모든 지표와 시세에는 데이터 출처(공식 API, 예시, 합성 데이터 구분)와 기준일을 함께 표시합니다. 자산 배분 이론 모델 비교 계산기(/wealth)는 보유 내역을 서버로 보내지 않는 브라우저 로컬 저장(Zero-Upload)이 기본값이며, 계정 DB 저장은 사용자가 명시적으로 선택한 경우에만 수행합니다.",
  },
  {
    badge: "운영 기준",
    title: "광고 및 제휴 원칙",
    body: "기초 학습, 상품 비교, 커뮤니티와 대화방은 무료로 개방합니다. 광고가 게재될 경우 본문, 목록, 비교표, 차트와 명확히 분리된 영역에만 광고 표시와 함께 노출하며, 상품 정렬 순서나 비교 계산 결과에 광고와 제휴가 개입하지 않습니다.",
  },
];

export function AboutPage() {
  return (
    <div className="app-page wts-page">
      <Header />
      <main
        className="academy-wrap"
        style={{
          maxWidth: "960px",
          display: "flex",
          flexDirection: "column",
          gap: "20px",
          wordBreak: "keep-all",
          overflowWrap: "break-word",
        }}
      >
        <section
          className="wts-panel"
          style={{
            padding: "32px 34px",
            display: "flex",
            flexWrap: "wrap",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "24px",
          }}
        >
          <div style={{ flex: "1 1 480px", display: "flex", flexDirection: "column", gap: "10px", minWidth: 0 }}>
            <p className="editorial-kicker" style={{ margin: 0 }}>ABOUT 나란 (naran)</p>
            <h1 style={{ margin: 0, fontSize: "clamp(24px, 3vw, 34px)", lineHeight: 1.32, letterSpacing: "-0.025em", color: "var(--text)" }}>
              증권 기본기 +@ 투자 실험실
            </h1>
            <p style={{ margin: 0, fontSize: "15.5px", lineHeight: 1.72, color: "var(--text)" }}>
              감으로 매매하기 전에 가설, 편향, 비용을 먼저 검증할 수 있게 돕는 금융 학습 및 실험 플랫폼입니다.
            </p>
            <p style={{ margin: 0, fontSize: "14px", lineHeight: 1.72, color: "var(--text-muted)" }}>
              나란(naran)은 처음 증권을 접하는 분도 상품 구조와 수수료 잠식을 차분하게 이해하고, 직접 세운 규칙을 데이터로 되짚어 볼 수 있는 도구를 만듭니다.
            </p>
            <div style={{ display: "flex", flexWrap: "wrap", gap: "8px", marginTop: "6px" }}>
              <Link to="/academy" className="btn btn-primary">증권 아카데미</Link>
              <Link to="/compare" className="btn btn-secondary">ETF/펀드 비교함</Link>
              <Link to="/wealth" className="btn btn-secondary">Zero-Upload 자산 계산기</Link>
              <Link to="/pricing" className="btn btn-secondary">멤버십 및 파일럿</Link>
            </div>
          </div>
          <Mascot pose="inspect" width={92} />
        </section>

        <section
          aria-label="나란 운영 원칙"
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
            gap: "16px",
          }}
        >
          {ABOUT_PILLARS.map((pillar) => (
            <article
              key={pillar.title}
              className="wts-panel"
              style={{
                padding: "22px 24px",
                border: "1px solid var(--border)",
                borderRadius: "16px",
                display: "flex",
                flexDirection: "column",
                gap: "10px",
              }}
            >
              <span
                className="academy-badge"
                style={{
                  alignSelf: "flex-start",
                  background: "var(--surface-soft)",
                  color: "var(--text-muted)",
                  border: "1px solid var(--border)",
                }}
              >
                {pillar.badge}
              </span>
              <h2 style={{ margin: 0, fontSize: "17px", fontWeight: 800, color: "var(--text)", lineHeight: 1.4 }}>
                {pillar.title}
              </h2>
              <p style={{ margin: 0, fontSize: "13.5px", lineHeight: 1.72, color: "var(--text-muted)" }}>
                {pillar.body}
              </p>
            </article>
          ))}
        </section>

        <section
          id="contact"
          className="wts-panel"
          style={{
            padding: "28px 32px",
            display: "flex",
            flexDirection: "column",
            gap: "16px",
          }}
        >
          <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "space-between", alignItems: "flex-start", gap: "12px" }}>
            <div style={{ display: "flex", flexDirection: "column", gap: "6px", maxWidth: "66ch" }}>
              <span
                className="academy-badge"
                style={{
                  alignSelf: "flex-start",
                  background: "var(--primary-tint)",
                  color: "var(--primary)",
                  border: "1px solid var(--soft-accent-border)",
                }}
              >
                교육, 대학 동아리, 크리에이터 제휴 문의
              </span>
              <h2 style={{ margin: 0, fontSize: "20px", fontWeight: 800, color: "var(--text)" }}>
                문의, 건의 및 Edu 파일럿 제휴 접수
              </h2>
              <p style={{ margin: 0, fontSize: "13.5px", lineHeight: 1.72, color: "var(--text-muted)" }}>
                대학 금융 동아리 및 학회 스터디 워크숍, 교육 기관 커리큘럼 연계, 크리에이터 콘텐츠 협업, 광고 및 스폰서십, 기능 건의와 오류 제보를 아래 양식으로 보내 주세요.
              </p>
            </div>
            <Link to="/pricing" className="btn btn-secondary">Edu / 팀 파일럿 보기</Link>
          </div>

          <div
            style={{
              padding: "14px 16px",
              borderRadius: "12px",
              border: "1px solid var(--border)",
              background: "var(--surface-paper)",
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(210px, 1fr))",
              gap: "10px 16px",
              fontSize: "12.5px",
              lineHeight: 1.65,
              color: "var(--text-muted)",
            }}
          >
            <div>
              <strong style={{ color: "var(--text)", display: "block", marginBottom: "2px" }}>대학 동아리 및 학회</strong>
              시뮬레이터 대량 체험, 그룹 워크숍용 편향 및 비용 리포트 지원
            </div>
            <div>
              <strong style={{ color: "var(--text)", display: "block", marginBottom: "2px" }}>금융 교육 및 강의</strong>
              증권 아카데미 커리큘럼 연계 및 강의용 샌드박스 환경 안내
            </div>
            <div>
              <strong style={{ color: "var(--text)", display: "block", marginBottom: "2px" }}>크리에이터 및 광고 제휴</strong>
              유형에서 제휴/광고를 선택해 채널명과 협업 목적을 남겨 주세요
            </div>
          </div>

          <InquiryForm />
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

function InquiryForm() {
  const [kind, setKind] = useState<"INQUIRY" | "SUGGESTION" | "AD" | "BUG">("INQUIRY");
  const [senderName, setSenderName] = useState("");
  const [senderEmail, setSenderEmail] = useState("");
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");
  const [busy, setBusy] = useState(false);
  const [doneId, setDoneId] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr(null);
    setDoneId(null);
    try {
      const res = await api.submitInquiry({ kind, senderName, senderEmail, subject, message });
      setDoneId(res.id);
      setSubject("");
      setMessage("");
    } catch (reason) {
      setErr(reason instanceof ApiError ? reason.message : "접수 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <form onSubmit={onSubmit} style={{ display: "grid", gap: "12px" }}>
      <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: "10px" }}>
        <label style={{ display: "flex", flexDirection: "column", gap: "5px", fontSize: "13px", color: "var(--text-muted)", fontWeight: 600 }}>
          유형
          <select className="field-input" value={kind} onChange={e => setKind(e.target.value as typeof kind)}>
            <option value="INQUIRY">일반 및 교육 파일럿 문의</option>
            <option value="SUGGESTION">기능 건의</option>
            <option value="AD">제휴 및 광고</option>
            <option value="BUG">오류 제보</option>
          </select>
        </label>
        <label style={{ display: "flex", flexDirection: "column", gap: "5px", fontSize: "13px", color: "var(--text-muted)", fontWeight: 600 }}>
          이름/소속
          <input className="field-input" value={senderName} onChange={e => setSenderName(e.target.value)} required maxLength={100} placeholder="홍길동 (또는 동아리/기관명)" />
        </label>
        <label style={{ display: "flex", flexDirection: "column", gap: "5px", fontSize: "13px", color: "var(--text-muted)", fontWeight: 600 }}>
          회신 이메일
          <input className="field-input" type="email" value={senderEmail} onChange={e => setSenderEmail(e.target.value)} required maxLength={200} placeholder="you@example.com" />
        </label>
      </div>
      <label style={{ display: "flex", flexDirection: "column", gap: "5px", fontSize: "13px", color: "var(--text-muted)", fontWeight: 600 }}>
        제목
        <input className="field-input" value={subject} onChange={e => setSubject(e.target.value)} required maxLength={200} placeholder="문의 또는 제휴 주제를 입력해 주세요" />
      </label>
      <label style={{ display: "flex", flexDirection: "column", gap: "5px", fontSize: "13px", color: "var(--text-muted)", fontWeight: 600 }}>
        내용
        <textarea className="field-input" rows={4} value={message} onChange={e => setMessage(e.target.value)} required maxLength={4000} placeholder="교육/동아리 인원, 희망 일정, 문의 내용을 자유롭게 적어 주세요" />
      </label>
      {err && <p style={{ margin: 0, color: "var(--danger-text)", fontSize: "13.5px" }} role="alert">{err}</p>}
      {doneId && (
        <p style={{ margin: 0, padding: "10px 12px", borderRadius: "10px", border: "1px solid var(--good-border)", background: "var(--good-bg)", color: "var(--good-text)", fontSize: "13.5px", fontVariantNumeric: "tabular-nums" }} role="status">
          정상 접수되었습니다. (접수 번호: {doneId})
        </p>
      )}
      <div>
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? "접수 중..." : "문의/제휴 보내기"}
        </button>
      </div>
    </form>
  );
}
