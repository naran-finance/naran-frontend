import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, NavLink } from "react-router-dom";
import Header from "../components/Header";
import AdminTabs from "../components/AdminTabs";
import SiteFooter from "../components/SiteFooter";
import { api, ApiError } from "../api/client";
import { useRevealOnScroll } from "../hooks/useMotion";
import type { AdminConceptSummary, AdminGlossaryTerm, AdminOverview } from "../api/types";

type ItemKind = "ALL" | "TERM" | "CONCEPT";
type ItemStatusFilter = "ALL" | "PENDING" | "DRAFT" | "PUBLISHED";
type SortOrder = "UPDATED" | "TITLE";

interface QueueItem {
  key: string;
  kind: "TERM" | "CONCEPT";
  slug: string;
  title: string;
  meta: string;
  status: "PUBLISHED" | "DRAFT";
  hasDraft: boolean;
  updatedAt: string;
  contentVersion: string;
  to: string;
}

interface HealthState {
  ok: boolean;
  status: string;
  latencyMs: number;
  checkedAt: string;
}

const REFRESH_OPTIONS = [
  { value: 0, label: "수동 갱신" },
  { value: 30, label: "30초 자동 갱신" },
  { value: 60, label: "60초 자동 갱신" },
];

function formatTime(iso: string | null | undefined) {
  if (!iso) return "-";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return iso;
  return date.toLocaleString("ko-KR", {
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  });
}

function pct(value: number, total: number) {
  if (total <= 0) return 0;
  return Math.round((value / total) * 100);
}

function errorText(reason: unknown, fallback: string) {
  return reason instanceof ApiError ? reason.message : reason instanceof Error ? reason.message : fallback;
}

/**
 * 동적, 반응형 관리자 운영 대시보드(/admin).
 * 실제 API(/admin/overview, /admin/glossary/terms, /admin/learning/concepts, /actuator/health/readiness)
 * 응답만 사용하며, 임의 가짜 지표를 만들지 않는다.
 */
export default function AdminDashboardPage() {
  const [overview, setOverview] = useState<AdminOverview | null>(null);
  const [terms, setTerms] = useState<AdminGlossaryTerm[]>([]);
  const [concepts, setConcepts] = useState<AdminConceptSummary[]>([]);
  const [health, setHealth] = useState<HealthState | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [forbidden, setForbidden] = useState(false);
  const [intervalSec, setIntervalSec] = useState(0);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [kindFilter, setKindFilter] = useState<ItemKind>("ALL");
  const [statusFilter, setStatusFilter] = useState<ItemStatusFilter>("ALL");
  const [query, setQuery] = useState("");
  const [sortOrder, setSortOrder] = useState<SortOrder>("UPDATED");
  useRevealOnScroll(overview ? "loaded" : "loading");

  const loadAll = useCallback(async (isInitial: boolean) => {
    if (isInitial) setLoading(true);
    else setRefreshing(true);
    setError(null);
    try {
      const me = await api.getMe();
      if (me.role !== "ADMIN") {
        setForbidden(true);
        return;
      }
      setForbidden(false);
      const [ov, termRes, conceptRes, ready] = await Promise.all([
        api.getAdminOverview(),
        api.getAdminGlossaryTerms(),
        api.getAdminConcepts(),
        api.checkReadiness(),
      ]);
      setOverview(ov);
      setTerms(termRes.items);
      setConcepts(conceptRes.items);
      setHealth(ready);
    } catch (reason) {
      setError(errorText(reason, "운영 현황을 불러오지 못했습니다."));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadAll(true);
  }, [loadAll]);

  useEffect(() => {
    if (intervalSec <= 0 || forbidden) return;
    const id = window.setInterval(() => {
      void loadAll(false);
    }, intervalSec * 1000);
    return () => window.clearInterval(id);
  }, [intervalSec, forbidden, loadAll]);

  useEffect(() => {
    if (!drawerOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setDrawerOpen(false);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [drawerOpen]);

  const queue = useMemo<QueueItem[]>(() => {
    const termItems: QueueItem[] = terms.map(item => ({
      key: `term:${item.slug}`,
      kind: "TERM",
      slug: item.slug,
      title: item.term,
      meta: `${item.categoryId}, ${item.level}`,
      status: item.status === "PUBLISHED" ? "PUBLISHED" : "DRAFT",
      hasDraft: item.hasDraft,
      updatedAt: item.updatedAt,
      contentVersion: item.contentVersion,
      to: "/admin/glossary",
    }));
    const conceptItems: QueueItem[] = concepts.map(item => ({
      key: `concept:${item.slug}`,
      kind: "CONCEPT",
      slug: item.slug,
      title: item.title,
      meta: `Lv.${item.level}, 확인 문제 ${item.quizCount}개`,
      status: item.status,
      hasDraft: item.hasDraft,
      updatedAt: item.updatedAt,
      contentVersion: item.contentVersion,
      to: "/admin/learning",
    }));
    return [...termItems, ...conceptItems];
  }, [terms, concepts]);

  const filteredQueue = useMemo(() => {
    const q = query.trim().toLocaleLowerCase();
    const list = queue.filter(item => {
      if (kindFilter !== "ALL" && item.kind !== kindFilter) return false;
      if (statusFilter === "PENDING" && !item.hasDraft) return false;
      if (statusFilter === "DRAFT" && item.status !== "DRAFT") return false;
      if (statusFilter === "PUBLISHED" && item.status !== "PUBLISHED") return false;
      if (!q) return true;
      return `${item.title} ${item.slug} ${item.meta}`.toLocaleLowerCase().includes(q);
    });
    return [...list].sort((a, b) => {
      if (sortOrder === "TITLE") return a.title.localeCompare(b.title, "ko");
      if (a.hasDraft !== b.hasDraft) return a.hasDraft ? -1 : 1;
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });
  }, [queue, kindFilter, statusFilter, query, sortOrder]);

  const pendingTotal = (overview?.pendingDrafts ?? 0) + (overview?.pendingConceptDrafts ?? 0);
  const termsTotal = (overview?.publishedTerms ?? 0) + (overview?.hiddenTerms ?? 0);
  const conceptsTotal = (overview?.publishedConcepts ?? 0) + (overview?.hiddenConcepts ?? 0);

  return (
    <div className="app-page">
      <Header />
      <div className="admin-shell">
        <div className="admin-mobile-bar">
          <strong>나란(naran) 관리자 콘솔</strong>
          <button type="button" className="btn btn-secondary" onClick={() => setDrawerOpen(true)}>
            메뉴
          </button>
        </div>

        <div
          className={`admin-backdrop${drawerOpen ? " is-open" : ""}`}
          aria-hidden="true"
          onClick={() => setDrawerOpen(false)}
        />

        <aside className={`admin-rail${drawerOpen ? " is-open" : ""}`} aria-label="관리자 사이드 메뉴">
          <div className="admin-rail-head">
            <div>
              <strong>나란(naran) Admin</strong>
              <span>운영, 콘텐츠, 상태 점검</span>
            </div>
            <button type="button" className="admin-rail-close" onClick={() => setDrawerOpen(false)}>
              닫기
            </button>
          </div>

          <nav className="admin-rail-group" aria-label="관리 화면">
            <span className="admin-rail-label">운영 콘솔</span>
            <NavLink end to="/admin" className={({ isActive }) => `admin-rail-link${isActive ? " is-active" : ""}`} onClick={() => setDrawerOpen(false)}>
              <span>통합 대시보드</span>
              {pendingTotal > 0 && <span className="admin-rail-badge" aria-label={`검토 대기 ${pendingTotal}건`}>{pendingTotal}</span>}
            </NavLink>
            <NavLink to="/admin/glossary" className={({ isActive }) => `admin-rail-link${isActive ? " is-active" : ""}`} onClick={() => setDrawerOpen(false)}>
              <span>용어 운영</span>
              {(overview?.pendingDrafts ?? 0) > 0 && <span className="admin-rail-badge">{overview?.pendingDrafts}</span>}
            </NavLink>
            <NavLink to="/admin/learning" className={({ isActive }) => `admin-rail-link${isActive ? " is-active" : ""}`} onClick={() => setDrawerOpen(false)}>
              <span>학습 개념, 확인 문제</span>
              {(overview?.pendingConceptDrafts ?? 0) > 0 && <span className="admin-rail-badge">{overview?.pendingConceptDrafts}</span>}
            </NavLink>
          </nav>

          <nav className="admin-rail-group" aria-label="빠른 이동">
            <span className="admin-rail-label">공개 서비스 점검</span>
            <Link to="/market" className="admin-rail-link" onClick={() => setDrawerOpen(false)}>시장 관찰</Link>
            <Link to="/course" className="admin-rail-link" onClick={() => setDrawerOpen(false)}>입문 과정</Link>
            <Link to="/models" className="admin-rail-link" onClick={() => setDrawerOpen(false)}>모델 실험실</Link>
            <Link to="/privacy" className="admin-rail-link" onClick={() => setDrawerOpen(false)}>개인정보 처리방침</Link>
            <Link to="/terms" className="admin-rail-link" onClick={() => setDrawerOpen(false)}>이용약관</Link>
          </nav>

          <div className="admin-rail-note">
            개인 식별 정보(이메일, 비밀번호, 원문 응답)는 이 대시보드에 표시하지 않습니다.
          </div>
        </aside>

        <main className="admin-content">
          <AdminTabs />

          <section className="admin-hero" data-reveal>
            <div>
              <p className="editorial-kicker">운영, 콘텐츠, 상태 점검</p>
              <h1>관리자 대시보드</h1>
              <p>회원, 학습 활동, 콘텐츠 공개 현황, API 준비 상태와 버전을 한눈에 점검합니다.</p>
            </div>
            {!forbidden && (
              <div className="admin-toolbar">
                <select
                  className="admin-select"
                  aria-label="자동 갱신 주기"
                  value={intervalSec}
                  onChange={event => setIntervalSec(Number(event.target.value))}
                >
                  {REFRESH_OPTIONS.map(option => (
                    <option key={option.value} value={option.value}>{option.label}</option>
                  ))}
                </select>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={loading || refreshing}
                  onClick={() => void loadAll(false)}
                >
                  {refreshing ? "갱신 중…" : "새로고침"}
                </button>
                <span className="admin-sync-meta">
                  기준 {formatTime(overview?.generatedAt)}
                </span>
              </div>
            )}
          </section>

          {forbidden ? (
            <section className="admin-panel" role="alert">
              <h2>관리자 권한이 필요합니다</h2>
              <p>이 계정은 일반 사용자 권한입니다. 관리자 계정은 서버 환경 변수(<code>FINMATE_ADMIN_EMAIL</code>)로만 부여할 수 있습니다.</p>
              <Link to="/" className="btn btn-secondary">홈으로 돌아가기</Link>
            </section>
          ) : error ? (
            <section className="admin-panel" role="alert">
              <h2>현황을 불러오지 못했습니다</h2>
              <p>{error}</p>
              <button type="button" className="btn btn-primary" onClick={() => void loadAll(true)}>다시 시도</button>
            </section>
          ) : loading ? (
            <div className="admin-kpi-grid" aria-busy="true" aria-label="불러오는 중">
              <div className="admin-skeleton" />
              <div className="admin-skeleton" />
              <div className="admin-skeleton" />
              <div className="admin-skeleton" />
            </div>
          ) : overview && (
            <>
              <section className="admin-kpi-grid" aria-label="핵심 지표">
                <article className="admin-kpi is-forest">
                  <span className="admin-kpi-label">전체 회원</span>
                  <strong className="admin-kpi-value">{overview.users.toLocaleString("ko-KR")}</strong>
                  <span className="admin-kpi-sub">관리자 {overview.admins.toLocaleString("ko-KR")}명</span>
                </article>
                <article className="admin-kpi is-good">
                  <span className="admin-kpi-label">완료된 성향 진단</span>
                  <strong className="admin-kpi-value">{overview.completedAssessments.toLocaleString("ko-KR")}</strong>
                  <span className="admin-kpi-sub">규칙 판정 + 근거 스냅샷</span>
                </article>
                <article className="admin-kpi is-forest">
                  <span className="admin-kpi-label">확인 문제 응시</span>
                  <strong className="admin-kpi-value">{overview.quizAttempts.toLocaleString("ko-KR")}</strong>
                  <span className="admin-kpi-sub">누적 채점 기록</span>
                </article>
                <article className="admin-kpi is-accent">
                  <span className="admin-kpi-label">검토 대기 초안</span>
                  <strong className="admin-kpi-value">{pendingTotal.toLocaleString("ko-KR")}</strong>
                  <span className="admin-kpi-sub">용어 {overview.pendingDrafts}, 개념 {overview.pendingConceptDrafts}</span>
                </article>
              </section>

              <section className="admin-grid-2">
                <article className="admin-panel">
                  <div className="admin-panel-head">
                    <h2>콘텐츠 공개 현황</h2>
                    <small>공개, 비공개, 대기 초안 비율</small>
                  </div>
                  <div className="admin-bar-list">
                    <div className="admin-bar-row">
                      <div className="admin-bar-meta">
                        <strong>주식 용어</strong>
                        <span>공개 {overview.publishedTerms} / 전체 {termsTotal} ({pct(overview.publishedTerms, termsTotal)}%)</span>
                      </div>
                      <div className="admin-bar-track" role="img" aria-label={`주식 용어 공개 ${overview.publishedTerms}건, 비공개 ${overview.hiddenTerms}건, 대기 초안 ${overview.pendingDrafts}건`}>
                        <div className="admin-bar-seg-pub" style={{ width: `${pct(overview.publishedTerms, termsTotal)}%` }} />
                        <div className="admin-bar-seg-draft" style={{ width: `${pct(overview.hiddenTerms, termsTotal)}%` }} />
                      </div>
                      <span className="admin-kpi-sub">비공개 {overview.hiddenTerms}건, 게시 대기 초안 {overview.pendingDrafts}건</span>
                    </div>

                    <div className="admin-bar-row">
                      <div className="admin-bar-meta">
                        <strong>학습 개념</strong>
                        <span>공개 {overview.publishedConcepts} / 전체 {conceptsTotal} ({pct(overview.publishedConcepts, conceptsTotal)}%)</span>
                      </div>
                      <div className="admin-bar-track" role="img" aria-label={`학습 개념 공개 ${overview.publishedConcepts}건, 비공개 ${overview.hiddenConcepts}건, 대기 초안 ${overview.pendingConceptDrafts}건`}>
                        <div className="admin-bar-seg-pub" style={{ width: `${pct(overview.publishedConcepts, conceptsTotal)}%` }} />
                        <div className="admin-bar-seg-draft" style={{ width: `${pct(overview.hiddenConcepts, conceptsTotal)}%` }} />
                      </div>
                      <span className="admin-kpi-sub">비공개 {overview.hiddenConcepts}건, 게시 대기 초안 {overview.pendingConceptDrafts}건</span>
                    </div>

                    <div className="admin-legend" aria-hidden="true">
                      <span><i style={{ background: "var(--good)" }} />공개</span>
                      <span><i style={{ background: "var(--border-strong)" }} />비공개</span>
                      <span><i style={{ background: "var(--accent)" }} />초안 대기 (별도 집계)</span>
                    </div>
                  </div>
                </article>

                <article className="admin-panel">
                  <div className="admin-panel-head">
                    <h2>시스템 상태, 버전</h2>
                    <small>/api/actuator/health/readiness</small>
                  </div>
                  <div className="admin-health-row">
                    <div className="admin-health-detail">
                      <strong>API, DB Readiness</strong>
                      <span>응답 {health ? `${health.latencyMs}ms, ${formatTime(health.checkedAt)}` : "-"}</span>
                    </div>
                    <span className={`admin-status-badge ${health?.ok ? "is-up" : "is-down"}`}>
                      {health?.ok ? "정상 (UP)" : health?.status ?? "확인 중"}
                    </span>
                  </div>
                  <dl className="admin-kv-list">
                    <div className="admin-kv">
                      <dt>용어 콘텐츠 버전</dt>
                      <dd>{overview.glossaryContentVersion}</dd>
                    </div>
                    <div className="admin-kv">
                      <dt>학습 콘텐츠 버전</dt>
                      <dd>{overview.learningContentVersion}</dd>
                    </div>
                    <div className="admin-kv">
                      <dt>성향 문체 모델</dt>
                      <dd>{overview.styleModelVersion}</dd>
                    </div>
                    <div className="admin-kv">
                      <dt>용어 검색 모델</dt>
                      <dd>{overview.termModelVersion}</dd>
                    </div>
                  </dl>
                </article>
              </section>

              <section className="admin-panel">
                <div className="admin-panel-head">
                  <h2>콘텐츠, 검토 대기 목록</h2>
                  <small>표시 {filteredQueue.length} / 전체 {queue.length}건</small>
                </div>

                <div className="admin-filter-bar">
                  <input
                    type="search"
                    className="admin-search"
                    placeholder="제목, 슬러그, 분류 검색…"
                    aria-label="콘텐츠 검색"
                    value={query}
                    onChange={event => setQuery(event.target.value)}
                  />
                  <div className="admin-pill-group" role="group" aria-label="유형 필터">
                    {([["ALL", "전체"], ["TERM", "용어"], ["CONCEPT", "학습 개념"]] as [ItemKind, string][]).map(([value, label]) => (
                      <button
                        key={value}
                        type="button"
                        className={`admin-pill-btn${kindFilter === value ? " is-active" : ""}`}
                        onClick={() => setKindFilter(value)}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <div className="admin-pill-group" role="group" aria-label="상태 필터">
                    {([["ALL", "모든 상태"], ["PENDING", "검토 대기"], ["DRAFT", "비공개"], ["PUBLISHED", "공개"]] as [ItemStatusFilter, string][]).map(([value, label]) => (
                      <button
                        key={value}
                        type="button"
                        className={`admin-pill-btn${statusFilter === value ? " is-active" : ""}`}
                        onClick={() => setStatusFilter(value)}
                      >
                        {label}
                      </button>
                    ))}
                  </div>
                  <select
                    className="admin-select"
                    aria-label="정렬 기준"
                    value={sortOrder}
                    onChange={event => setSortOrder(event.target.value as SortOrder)}
                  >
                    <option value="UPDATED">대기 우선, 최신 수정순</option>
                    <option value="TITLE">제목 가나다순</option>
                  </select>
                </div>

                {filteredQueue.length === 0 ? (
                  <div className="admin-empty">조건에 맞는 콘텐츠가 없습니다.</div>
                ) : (
                  <div className="admin-table-wrap">
                    <table className="admin-table">
                      <thead>
                        <tr>
                          <th scope="col">항목</th>
                          <th scope="col">유형</th>
                          <th scope="col">공개 상태</th>
                          <th scope="col">초안</th>
                          <th scope="col">최종 수정</th>
                          <th scope="col">이동</th>
                        </tr>
                      </thead>
                      <tbody>
                        {filteredQueue.slice(0, 40).map(item => (
                          <tr key={item.key}>
                            <td data-label="항목">
                              <strong>{item.title}</strong>
                              <small>{item.slug}, {item.meta}</small>
                            </td>
                            <td data-label="유형">{item.kind === "TERM" ? "용어" : "학습 개념"}</td>
                            <td data-label="공개 상태">
                              <span className={`admin-status-badge ${item.status === "PUBLISHED" ? "is-up" : "is-muted"}`}>
                                {item.status === "PUBLISHED" ? "공개" : "비공개"}
                              </span>
                            </td>
                            <td data-label="초안">
                              {item.hasDraft
                                ? <span className="admin-status-badge is-pending">검토 대기</span>
                                : <span className="admin-sync-meta">없음</span>}
                            </td>
                            <td data-label="최종 수정">{formatTime(item.updatedAt)}</td>
                            <td data-label="이동">
                              <Link to={item.to} className="admin-table-action">편집 열기 →</Link>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>

              <section className="admin-panel">
                <div className="admin-panel-head">
                  <h2>보안, 정보보호 경계</h2>
                  <small>현재 백엔드, 인프라 기준</small>
                </div>
                <ul className="admin-guard-list">
                  <li>
                    <strong>비밀번호, 세션 보호</strong>
                    <span>BCrypt 해시 저장, 256비트 세션 토큰의 SHA-256 해시만 DB 보관</span>
                  </li>
                  <li>
                    <strong>요청 제한, 로그인 잠금</strong>
                    <span>IP/사용자 토큰 버킷 및 연속 5회 실패 시 15분 잠금 (CloudFront→ALB 2홉 설정 준비)</span>
                  </li>
                  <li>
                    <strong>운영 환경 격리</strong>
                    <span>Lab 모의거래소, 외부 실계좌 키는 <code>prod</code> 프로필에서 <code>LabProdGuard</code>로 기동 차단</span>
                  </li>
                  <li>
                    <strong>비밀값, 개인정보 최소화</strong>
                    <span>SSM SecureString 주입(평문 미커밋), 탈퇴 즉시 연쇄 삭제, 진단 원문 미저장</span>
                  </li>
                </ul>
              </section>
            </>
          )}
        </main>
      </div>
      <SiteFooter />
    </div>
  );
}
