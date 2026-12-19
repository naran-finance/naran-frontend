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

export function AboutPage() {
  return (
    <div className="app-page wts-page">
      <Header />
      <main className="academy-wrap" style={{ maxWidth: "880px" }}>
        <article className="wts-panel" style={{ padding: "36px 40px", display: "flex", flexDirection: "column", gap: "24px" }}>
          <header>
            <p className="editorial-kicker">서비스 소개</p>
            <h1 style={{ margin: "0 0 10px", fontSize: "clamp(26px, 3vw, 34px)", color: "var(--text)" }}>나란은 이런 서비스입니다</h1>
            <p style={{ margin: 0, fontSize: "16px", lineHeight: 1.7, color: "var(--text-muted)" }}>
              증권과 주식 구조 학습부터 ETF/펀드 비교까지, 처음 보는 사람도 차분하게 이해할 수 있게 정리합니다.
            </p>
          </header>
          <section>
            <h2 style={{ margin: "0 0 8px", fontSize: "19px", color: "var(--text)" }}>하는 일</h2>
            <p style={{ margin: 0, lineHeight: 1.75, color: "var(--text-muted)" }}>
              국내외 주요 증권 지표, 금융 용어, 파생상품 구조 시뮬레이션과 함께 ETF/펀드의 보수, 규모, 거래대금을 같은 기준일 숫자로 보여 줍니다.
            </p>
          </section>
          <section>
            <h2 style={{ margin: "0 0 8px", fontSize: "19px", color: "var(--text)" }}>하지 않는 일</h2>
            <p style={{ margin: 0, lineHeight: 1.75, color: "var(--text-muted)" }}>
              특정 종목이나 상품을 사라거나 팔라고 권하지 않습니다. 주문과 가입을 중개하지 않으며, 상품 정렬과 비교 결과에 광고나 제휴가 개입하지 않습니다.
            </p>
          </section>
          <section>
            <h2 style={{ margin: "0 0 8px", fontSize: "19px", color: "var(--text)" }}>광고 및 운영 원칙</h2>
            <p style={{ margin: 0, lineHeight: 1.75, color: "var(--text-muted)" }}>
              핵심 학습과 비교 기능은 무료로 제공합니다. 광고가 게재될 경우 본문, 목록, 비교표, 차트와 명확히 분리된 영역에만 “광고” 표시와 함께 노출합니다.
            </p>
          </section>
          <section id="contact" style={{ paddingTop: "16px", borderTop: "1px solid var(--border)" }}>
            <h2 style={{ margin: "0 0 8px", fontSize: "19px", color: "var(--text)" }}>문의, 건의 및 제휴/광고</h2>
            <p style={{ margin: "0 0 14px", lineHeight: 1.75, color: "var(--text-muted)" }}>
              일반 문의, 기능 건의, 교육 협업, 광고/스폰서십 및 오류 제보를 아래 양식으로 남겨 주세요.
            </p>
            <InquiryForm />
          </section>
        </article>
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
            <option value="INQUIRY">일반 문의</option>
            <option value="SUGGESTION">기능 건의</option>
            <option value="AD">제휴/광고</option>
            <option value="BUG">오류 제보</option>
          </select>
        </label>
        <label style={{ display: "flex", flexDirection: "column", gap: "5px", fontSize: "13px", color: "var(--text-muted)", fontWeight: 600 }}>
          이름/소속
          <input className="field-input" value={senderName} onChange={e => setSenderName(e.target.value)} required maxLength={100} placeholder="홍길동" />
        </label>
        <label style={{ display: "flex", flexDirection: "column", gap: "5px", fontSize: "13px", color: "var(--text-muted)", fontWeight: 600 }}>
          회신 이메일
          <input className="field-input" type="email" value={senderEmail} onChange={e => setSenderEmail(e.target.value)} required maxLength={200} placeholder="you@example.com" />
        </label>
      </div>
      <label style={{ display: "flex", flexDirection: "column", gap: "5px", fontSize: "13px", color: "var(--text-muted)", fontWeight: 600 }}>
        제목
        <input className="field-input" value={subject} onChange={e => setSubject(e.target.value)} required maxLength={200} placeholder="제목을 입력해 주세요" />
      </label>
      <label style={{ display: "flex", flexDirection: "column", gap: "5px", fontSize: "13px", color: "var(--text-muted)", fontWeight: 600 }}>
        내용
        <textarea className="field-input" rows={4} value={message} onChange={e => setMessage(e.target.value)} required maxLength={4000} placeholder="문의 또는 건의 내용을 자유롭게 적어 주세요" />
      </label>
      {err && <p style={{ margin: 0, color: "var(--danger-text)", fontSize: "13.5px" }} role="alert">{err}</p>}
      {doneId && (
        <p style={{ margin: 0, padding: "10px 12px", borderRadius: "10px", background: "var(--good-bg)", color: "var(--good-text)", fontSize: "13.5px" }} role="status">
          정상 접수되었습니다. (접수 번호: {doneId})
        </p>
      )}
      <div>
        <button type="submit" className="btn btn-primary" disabled={busy}>
          {busy ? "접수 중..." : "문의/건의 보내기"}
        </button>
      </div>
    </form>
  );
}

export function NotFoundPage() {
  return (
    <Shell>
      <div className="empty">
        <Mascot pose="empty" />
        <p>페이지를 찾을 수 없습니다.</p>
        <Link to="/" className="text-btn">
          홈으로
        </Link>
      </div>
    </Shell>
  );
}

/** 출시 전 법률 검토가 필요한 초안. 화면에 초안임을 밝힌다. */
export function PrivacyPage() {
  return (
    <Shell rail={false}>
      <article className="article">
        <h1>개인정보처리방침</h1>
        <p className="lead">초안입니다. 정식 서비스 전 법률 검토를 거쳐 확정합니다.</p>
        <section>
          <h2>모으는 정보</h2>
          <p>로그인 없이 쓰는 기능(검색, 목록, 상세, 비교)은 개인정보를 받지 않습니다. 관심 목록과 비교 바구니는 이용자 브라우저의 저장소에 저장됩니다. 비교를 실행할 때는 상품 코드만 서버로 보내며, 누가 요청했는지와 함께 저장하지 않습니다. 회원 기능을 쓰면 이메일, 이름, 암호화된 비밀번호를 저장합니다.</p>
        </section>
        <section>
          <h2>광고와 쿠키</h2>
          <p>광고를 시작하면 광고 사업자가 쿠키나 비슷한 기술로 광고를 고를 수 있습니다. 시작 전에 이 항목에 광고 사업자, 쿠키 종류, 거부 방법을 적고 동의 절차를 마련합니다.</p>
        </section>
        <section>
          <h2>보관과 삭제</h2>
          <p>탈퇴 기능을 열기 전까지는 문의처로 삭제를 요청하면 지체 없이 삭제합니다. 법령이 보관을 요구하는 경우에는 그 기간만 보관합니다.</p>
        </section>
        <section>
          <h2>문의</h2>
          <p>개인정보 관련 문의처는 정식 서비스 시작 전에 이 자리에 공개합니다.</p>
        </section>
      </article>
    </Shell>
  );
}

export function TermsPage() {
  return (
    <Shell rail={false}>
      <article className="article">
        <h1>이용약관</h1>
        <p className="lead">초안입니다. 정식 서비스 전 법률 검토를 거쳐 확정합니다.</p>
        <section>
          <h2>서비스의 성격</h2>
          <p>나란은 금융 교육 및 상품 정보 비교 서비스입니다. 투자자문, 투자권유, 금융상품 판매, 중개를 하지 않습니다. 화면의 숫자는 기준일과 출처를 함께 표시하며, 실제 거래 전에는 운용사와 판매사의 공식 자료를 확인해야 합니다.</p>
        </section>
        <section>
          <h2>정보의 정확성</h2>
          <p>공개 데이터를 가공해 보여 주는 과정에서 지연이나 오류가 생길 수 있습니다. 서비스는 정보의 완전성을 보장하지 않으며, 이를 근거로 한 투자 결과에 책임지지 않습니다.</p>
        </section>
        <section>
          <h2>광고</h2>
          <p>광고를 시작하면 “광고”로 표시하며, 광고가 상품 목록의 순서나 비교 결과에 영향을 주지 않습니다.</p>
        </section>
      </article>
    </Shell>
  );
}
