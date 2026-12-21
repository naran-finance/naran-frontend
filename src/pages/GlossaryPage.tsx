import { useCallback, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Header from "../components/Header";
import Icon from "../components/Icon";
import SiteFooter from "../components/SiteFooter";
import Mascot from "../components/platform/Mascot";
import GlossaryLevel from "../components/GlossaryLevel";
import { Skeleton } from "../components/Skeleton";
import { useAuth } from "../context/AuthContext";
import { api, ApiError } from "../api/client";
import type {
  GlossaryCategory,
  GlossaryQuiz,
  GlossaryQuizResult,
  GlossaryTerm,
  GlossaryTermSummary,
  TermSearchResponse,
} from "../api/types";

type Tab = "browse" | "bookmarks" | "quiz";
type ListSide = "left" | "right";

const LAYOUT_KEY = "naran.glossary.layout.v1";

const CURATED_BUNDLES: { id: string; label: string; desc: string; category?: string; level?: string }[] = [
  { id: "basics", label: "입문 필수", desc: "기초 난이도 전체", level: "BASIC" },
  { id: "market", label: "시장과 거래 제도", desc: "거래시간, 호가, VI", category: "market" },
  { id: "valuation", label: "가치평가 핵심", desc: "PER, PBR, ROE 등", category: "valuation" },
  { id: "funds", label: "ETF/펀드 구조", desc: "총보수, 괴리율, NAV", category: "funds" },
  { id: "derivatives", label: "선물과 옵션", desc: "증거금, 콜/풋, 승수", category: "derivatives" },
  { id: "tax", label: "세금과 절세", desc: "거래세, ISA, 배당세", category: "tax" },
];

const ROADMAP_LINKS = [
  { to: "/course", label: "입문 과정" },
  { to: "/roadmap", label: "성향별 학습 로드맵" },
  { to: "/investing-roadmap", label: "투자 로드맵" },
  { to: "/academy", label: "증권 아카데미" },
];

function readListSide(): ListSide {
  try {
    return localStorage.getItem(LAYOUT_KEY) === "right" ? "right" : "left";
  } catch {
    return "left";
  }
}

function errorMessage(error: unknown) {
  return error instanceof ApiError ? error.message : "자료를 불러오지 못했습니다. 다시 시도해 주세요.";
}

/** 스크롤을 최소화한 분할 패널형 용어 사전 워크벤치 (뭉치집 + 목록 좌/우 전환 + 인라인 상세 리더). */
export default function GlossaryPage() {
  const { isAuthenticated } = useAuth();
  const [params, setParams] = useSearchParams();
  const [tab, setTab] = useState<Tab>("browse");
  const [listSide, setListSide] = useState<ListSide>(readListSide);
  const [railOpen, setRailOpen] = useState(true);

  const [categories, setCategories] = useState<GlossaryCategory[]>([]);
  const [category, setCategory] = useState(() => params.get("category") ?? "");
  const [level, setLevel] = useState("");
  const [activeBundle, setActiveBundle] = useState<string>("");
  const [draft, setDraft] = useState(() => params.get("q") ?? "");
  const [query, setQuery] = useState(() => (params.get("q") ?? "").trim());

  const [terms, setTerms] = useState<GlossaryTermSummary[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const [semantic, setSemantic] = useState<TermSearchResponse | null>(null);

  const [selectedSlug, setSelectedSlug] = useState<string>(() => params.get("term") ?? "");
  const [detail, setDetail] = useState<GlossaryTerm | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [titleMap, setTitleMap] = useState<Record<string, string>>({});

  const [bookmarkSlugs, setBookmarkSlugs] = useState<Set<string>>(new Set());
  const [bookmarkBusy, setBookmarkBusy] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(LAYOUT_KEY, listSide);
    } catch {
      /* 저장소를 못 써도 화면은 동작한다 */
    }
  }, [listSide]);

  useEffect(() => {
    api.getGlossaryCategories()
      .then(data => setCategories([...data.categories].sort((a, b) => a.order - b.order)))
      .catch(reason => setError(errorMessage(reason)));
    api.getGlossaryTerms()
      .then(data => {
        const map: Record<string, string> = {};
        data.terms.forEach(t => { map[t.slug] = t.term; });
        setTitleMap(map);
      })
      .catch(() => undefined);
  }, []);

  useEffect(() => {
    if (!isAuthenticated) {
      setBookmarkSlugs(new Set());
      return;
    }
    let alive = true;
    api.getGlossaryBookmarks()
      .then(data => {
        if (alive) setBookmarkSlugs(new Set(data.terms.map(t => t.slug)));
      })
      .catch(() => undefined);
    return () => { alive = false; };
  }, [isAuthenticated]);

  useEffect(() => {
    if (tab === "quiz") return;
    let alive = true;
    setLoading(true);
    setError(null);
    if (tab === "bookmarks" && !isAuthenticated) {
      setTerms([]);
      setTotal(0);
      setLoading(false);
      return;
    }
    const loader = tab === "bookmarks"
      ? api.getGlossaryBookmarks().then(data => ({ terms: data.terms, total: data.terms.length }))
      : api.getGlossaryTerms({ q: query, category, level });
    loader
      .then(data => {
        if (!alive) return;
        setTerms(data.terms);
        setTotal(data.total);
        setSelectedSlug(prev => {
          if (prev && data.terms.some(t => t.slug === prev)) return prev;
          return data.terms[0]?.slug ?? "";
        });
      })
      .catch(reason => { if (alive) setError(errorMessage(reason)); })
      .finally(() => { if (alive) setLoading(false); });
    return () => { alive = false; };
  }, [tab, query, category, level, retry, isAuthenticated]);

  useEffect(() => {
    if (tab !== "browse" || query.length < 2) {
      setSemantic(null);
      return;
    }
    let alive = true;
    api.searchTermsByQuestion(query, 4)
      .then(data => { if (alive) setSemantic(data); })
      .catch(() => { if (alive) setSemantic(null); });
    return () => { alive = false; };
  }, [tab, query]);

  useEffect(() => {
    if (tab === "quiz" || !selectedSlug) {
      setDetail(null);
      setDetailError(null);
      return;
    }
    let alive = true;
    setDetailLoading(true);
    setDetailError(null);
    api.getGlossaryTerm(selectedSlug)
      .then(data => { if (alive) setDetail(data); })
      .catch(reason => { if (alive) setDetailError(errorMessage(reason)); })
      .finally(() => { if (alive) setDetailLoading(false); });
    return () => { alive = false; };
  }, [tab, selectedSlug]);

  const applyBundle = (bundle: (typeof CURATED_BUNDLES)[number]) => {
    setTab("browse");
    setActiveBundle(bundle.id);
    setCategory(bundle.category ?? "");
    setLevel(bundle.level ?? "");
    setDraft("");
    setQuery("");
    const next = new URLSearchParams(params);
    if (bundle.category) next.set("category", bundle.category);
    else next.delete("category");
    next.delete("q");
    setParams(next, { replace: true });
  };

  const applyCategory = (id: string) => {
    setTab("browse");
    setActiveBundle("");
    setCategory(id);
    const next = new URLSearchParams(params);
    if (id) next.set("category", id);
    else next.delete("category");
    setParams(next, { replace: true });
  };

  const toggleBookmark = async () => {
    if (!detail || !isAuthenticated || bookmarkBusy) return;
    setBookmarkBusy(true);
    const saved = bookmarkSlugs.has(detail.slug);
    try {
      if (saved) {
        await api.removeGlossaryBookmark(detail.slug);
        setBookmarkSlugs(prev => {
          const next = new Set(prev);
          next.delete(detail.slug);
          return next;
        });
      } else {
        await api.addGlossaryBookmark(detail.slug);
        setBookmarkSlugs(prev => {
          const next = new Set(prev);
          next.add(detail.slug);
          return next;
        });
      }
    } finally {
      setBookmarkBusy(false);
    }
  };

  const totalCatalog = categories.reduce((sum, item) => sum + item.termCount, 0);

  return (
    <div className="app-page wts-page">
      <Header />
      <main className="dict-shell">
        <div className="dict-toolbar">
          <div className="dict-title-group">
            <h1>용어 사전</h1>
            <span className="dict-count">{totalCatalog > 0 ? `${totalCatalog}개 용어` : ""}</span>
          </div>

          <div className="wts-seg" role="tablist" aria-label="용어 사전 모드">
            {(["browse", "bookmarks", "quiz"] as const).map(value => (
              <button
                key={value}
                type="button"
                role="tab"
                aria-selected={tab === value}
                className={tab === value ? "is-active" : ""}
                onClick={() => setTab(value)}
              >
                {{ browse: "사전 탐색", bookmarks: "저장한 용어", quiz: "확인 문제" }[value]}
              </button>
            ))}
          </div>

          {tab !== "quiz" && (
            <div className="dict-layout-controls">
              <button
                type="button"
                className="dict-tool-btn"
                aria-pressed={railOpen}
                onClick={() => setRailOpen(prev => !prev)}
              >
                {railOpen ? "뭉치집 접기" : "뭉치집 열기"}
              </button>
              <button
                type="button"
                className="dict-tool-btn"
                onClick={() => setListSide(prev => (prev === "left" ? "right" : "left"))}
                title="용어 목록 패널 위치 전환"
              >
                {listSide === "left" ? "목록 우측으로" : "목록 좌측으로"}
              </button>
            </div>
          )}
        </div>

        {tab === "quiz" ? (
          <div className="dict-quiz-wrap">
            <GlossaryQuizPanel categories={categories} category={category} setCategory={setCategory} />
          </div>
        ) : (
          <div className={`dict-workbench${railOpen ? " has-rail" : ""}${listSide === "right" ? " is-list-right" : ""}`}>
            {railOpen && (
              <aside className="dict-rail" aria-label="용어 뭉치집과 분야">
                <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: "4px", padding: "4px 6px 10px", borderBottom: "1px solid var(--border)" }}>
                  <Mascot pose="inspect" width={108} />
                  <span style={{ fontSize: "11px", color: "var(--text-faint)" }}>도란을 눌러 보세요</span>
                </div>
                <section className="dict-rail-section">
                  <h2>학습 뭉치집</h2>
                  <div className="dict-bundle-list">
                    <button
                      type="button"
                      className={`dict-rail-item${!category && !level && !activeBundle ? " is-active" : ""}`}
                      onClick={() => {
                        setTab("browse");
                        setActiveBundle("");
                        setCategory("");
                        setLevel("");
                        setDraft("");
                        setQuery("");
                      }}
                    >
                      <span>전체 보기</span>
                      <strong>{totalCatalog || ""}</strong>
                    </button>
                    {CURATED_BUNDLES.map(bundle => (
                      <button
                        key={bundle.id}
                        type="button"
                        className={`dict-rail-item${activeBundle === bundle.id ? " is-active" : ""}`}
                        onClick={() => applyBundle(bundle)}
                      >
                        <span>{bundle.label}</span>
                      </button>
                    ))}
                  </div>
                </section>

                <section className="dict-rail-section">
                  <h2>분야별 ({categories.length})</h2>
                  <div className="dict-bundle-list">
                    {categories.map(item => (
                      <button
                        key={item.id}
                        type="button"
                        className={`dict-rail-item${!activeBundle && category === item.id ? " is-active" : ""}`}
                        onClick={() => applyCategory(item.id)}
                      >
                        <span>{item.name}</span>
                        <strong>{item.termCount}</strong>
                      </button>
                    ))}
                  </div>
                </section>

                <section className="dict-rail-section">
                  <h2>연결 로드맵</h2>
                  <div className="dict-bundle-list">
                    {ROADMAP_LINKS.map(link => (
                      <Link key={link.to} to={link.to} className="dict-rail-link">
                        <span>{link.label}</span>
                        <span aria-hidden="true">→</span>
                      </Link>
                    ))}
                  </div>
                </section>
              </aside>
            )}

            <section className="dict-list-pane" aria-label="용어 목록">
              {tab === "browse" && (
                <div className="dict-list-head">
                  <form
                    className="dict-search-form"
                    role="search"
                    onSubmit={event => {
                      event.preventDefault();
                      setQuery(draft.trim());
                    }}
                  >
                    <Icon name="search" size={16} />
                    <input
                      type="search"
                      value={draft}
                      onChange={event => {
                        setDraft(event.target.value);
                        if (!event.target.value.trim()) setQuery("");
                      }}
                      placeholder="용어, 문장으로 검색 (예: 주가 배수)"
                      aria-label="용어 검색"
                    />
                    {draft && (
                      <button
                        type="button"
                        className="dict-clear-btn"
                        aria-label="검색어 지우기"
                        onClick={() => {
                          setDraft("");
                          setQuery("");
                        }}
                      >
                        ×
                      </button>
                    )}
                  </form>
                  <div className="dict-level-row">
                    {[
                      { key: "", label: "전체" },
                      { key: "BASIC", label: "기초" },
                      { key: "INTERMEDIATE", label: "중급" },
                      { key: "ADVANCED", label: "심화" },
                    ].map(lv => (
                      <button
                        key={lv.key || "ALL"}
                        type="button"
                        className={`dict-level-pill${level === lv.key ? " is-active" : ""}`}
                        onClick={() => {
                          setActiveBundle("");
                          setLevel(lv.key);
                        }}
                      >
                        {lv.label}
                      </button>
                    ))}
                    <span className="dict-result-count">{loading ? "" : `${total}건`}</span>
                  </div>
                  {semantic && semantic.results.length > 0 && (
                    <div className="dict-semantic-bar">
                      <span>의미 추천</span>
                      {semantic.results.map(hit => (
                        <button
                          key={hit.slug}
                          type="button"
                          className="dict-semantic-chip"
                          onClick={() => setSelectedSlug(hit.slug)}
                        >
                          {hit.term}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              <div className="dict-list-scroll">
                {tab === "bookmarks" && !isAuthenticated && (
                  <div className="dict-empty-msg">
                    <Link to="/login" className="btn btn-primary btn-small">로그인</Link>
                    <p>로그인하면 저장한 용어와 북마크가 여기에 모입니다.</p>
                  </div>
                )}
                {error && (
                  <div className="dict-empty-msg" role="alert">
                    <p>{error}</p>
                    <button type="button" className="btn btn-secondary btn-small" onClick={() => setRetry(v => v + 1)}>다시 시도</button>
                  </div>
                )}
                {loading && (
                  <div className="dict-list-loading">
                    {Array.from({ length: 8 }).map((_, idx) => (
                      <div key={idx} className="dict-sk-row">
                        <Skeleton width="42%" height={15} />
                        <Skeleton width="88%" height={12} />
                      </div>
                    ))}
                  </div>
                )}
                {!loading && !error && !(tab === "bookmarks" && !isAuthenticated) && terms.length === 0 && (
                  <div className="dict-empty-msg" style={{ wordBreak: "keep-all", overflowWrap: "break-word", lineHeight: 1.65 }}>
                    {tab === "bookmarks" ? (
                      <>
                        <p>아직 저장한 용어가 없습니다.</p>
                        <p>용어를 읽고 저장 버튼을 눌러 보세요.</p>
                      </>
                    ) : (
                      <p>조건에 맞는 용어가 없습니다.</p>
                    )}
                  </div>
                )}
                {!loading && !error && terms.map(term => {
                  const active = selectedSlug === term.slug;
                  return (
                    <button
                      key={term.slug}
                      type="button"
                      className={`dict-row${active ? " is-active" : ""}`}
                      onClick={() => setSelectedSlug(term.slug)}
                    >
                      <div className="dict-row-top">
                        <strong>{term.term}</strong>
                        <GlossaryLevel level={term.level} />
                      </div>
                      <p>{term.definition}</p>
                    </button>
                  );
                })}
              </div>
            </section>

            <article className="dict-reader-pane" aria-label="선택한 용어 설명">
              {detailLoading && (
                <div className="dict-reader-inner sk-stack">
                  <Skeleton width="40%" height={28} />
                  <Skeleton width="25%" height={15} />
                  <Skeleton height={18} />
                  <Skeleton height={18} width="85%" />
                  <Skeleton height={84} />
                </div>
              )}
              {!detailLoading && detailError && (
                <div className="dict-empty-msg" role="alert"><p>{detailError}</p></div>
              )}
              {!detailLoading && !detailError && !detail && (
                <div className="dict-empty-msg">
                  <p>목록에서 용어를 선택하면 정의, 계산식, 예시, 주의점을 바로 읽을 수 있습니다.</p>
                </div>
              )}
              {!detailLoading && !detailError && detail && (
                <div className="dict-reader-inner" style={{ wordBreak: "keep-all", overflowWrap: "break-word" }}>
                  <header className="dict-reader-head">
                    <div>
                      <div className="dict-reader-badges">
                        <GlossaryLevel level={detail.level} />
                        {detail.english && <span className="dict-eng">{detail.english}</span>}
                      </div>
                      <h2>{detail.term}</h2>
                      {detail.fullName && detail.fullName !== detail.term && (
                        <p className="dict-fullname">{detail.fullName}</p>
                      )}
                    </div>
                    <div className="dict-reader-actions">
                      {isAuthenticated ? (
                        <button
                          type="button"
                          className={`btn btn-small ${bookmarkSlugs.has(detail.slug) ? "btn-primary" : "btn-secondary"}`}
                          disabled={bookmarkBusy}
                          onClick={toggleBookmark}
                        >
                          {bookmarkSlugs.has(detail.slug) ? "저장됨" : "저장"}
                        </button>
                      ) : (
                        <Link to="/login" className="btn btn-secondary btn-small">저장(로그인)</Link>
                      )}
                      <Link to={`/glossary/${detail.slug}`} className="dict-ext-link">고유 주소 ↗</Link>
                    </div>
                  </header>

                  <p className="dict-lead" style={{ maxWidth: "70ch" }}>{detail.definition}</p>

                  {detail.explanation && (
                    <section className="dict-section" style={{ maxWidth: "70ch" }}>
                      <h3>쉽게 이해하기</h3>
                      <p>{detail.explanation}</p>
                    </section>
                  )}

                  {detail.formula && (
                    <section className="dict-section" style={{ maxWidth: "70ch" }}>
                      <h3>계산식</h3>
                      <div className="dict-formula">{detail.formula}</div>
                    </section>
                  )}

                  {detail.example && (
                    <section className="dict-section" style={{ maxWidth: "70ch" }}>
                      <h3>실제 예시</h3>
                      <div className="dict-example">{detail.example}</div>
                    </section>
                  )}

                  {detail.caution && (
                    <section className="dict-section" style={{ maxWidth: "70ch" }}>
                      <h3>볼 때 주의할 점</h3>
                      <div className="dict-caution">{detail.caution}</div>
                    </section>
                  )}

                  {detail.related.length > 0 && (
                    <section className="dict-section">
                      <h3>함께 보면 좋은 용어</h3>
                      <div className="dict-related-chips">
                        {detail.related.map(slug => (
                          <button
                            key={slug}
                            type="button"
                            className="wts-chip"
                            onClick={() => setSelectedSlug(slug)}
                          >
                            {titleMap[slug] ?? slug}
                          </button>
                        ))}
                      </div>
                    </section>
                  )}

                  <footer className="dict-reader-foot">
                    <span>
                      출처:{" "}
                      {detail.sourceUrl ? (
                        <a href={detail.sourceUrl} target="_blank" rel="noopener noreferrer">{detail.sourceName} ↗</a>
                      ) : detail.sourceName}
                    </span>
                    {detail.conceptSlug && (
                      <Link to={`/learn?concept=${encodeURIComponent(detail.conceptSlug)}`} className="wts-more-link">
                        개념 학습으로 이어가기 →
                      </Link>
                    )}
                  </footer>
                </div>
              )}
            </article>
          </div>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}

function GlossaryQuizPanel({ categories, category, setCategory }: { categories: GlossaryCategory[]; category: string; setCategory: (value: string) => void }) {
  const [quiz, setQuiz] = useState<GlossaryQuiz | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [result, setResult] = useState<GlossaryQuizResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [grading, setGrading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    setResult(null);
    setAnswers({});
    try {
      setQuiz(await api.getGlossaryQuiz(category || undefined));
    } catch (reason) {
      setQuiz(null);
      setError(errorMessage(reason));
    } finally {
      setLoading(false);
    }
  }, [category]);

  useEffect(() => { void load(); }, [load]);

  async function grade() {
    if (!quiz || grading) return;
    setGrading(true);
    setError(null);
    try {
      setResult(await api.gradeGlossaryQuiz(quiz, quiz.questions.map(item => ({ questionId: item.id, choiceId: answers[item.id] }))));
    } catch (reason) {
      setError(errorMessage(reason));
    } finally {
      setGrading(false);
    }
  }

  return (
    <section className="glossary-quiz" style={{ wordBreak: "keep-all", overflowWrap: "break-word" }}>
      <div className="wts-panel dict-quiz-intro">
        <div>
          <h2>짧게 확인하기</h2>
          <p>정답은 제출 전까지 보이지 않으며 틀린 문항은 복습 목록에 남습니다.</p>
        </div>
        <select className="field-input" value={category} onChange={event => setCategory(event.target.value)} aria-label="문제 분야">
          <option value="">전체 분야</option>
          {categories.map(item => <option key={item.id} value={item.id}>{item.name}</option>)}
        </select>
      </div>
      {error && <p className="error-text" role="alert">{error}</p>}
      {loading && <div className="wts-panel sk-stack"><Skeleton height={20} width="50%" /><Skeleton height={44} /><Skeleton height={44} /></div>}
      {!loading && quiz?.questions.length === 0 && <div className="wts-panel dict-empty-msg">이 분야에 준비된 문제가 없습니다.</div>}
      {quiz && quiz.questions.map((item, index) => {
        const feedback = result?.items.find(entry => entry.questionId === item.id);
        return (
          <fieldset className="wts-panel glossary-quiz-question" key={item.id} disabled={!!result}>
            <legend>{index + 1}. {item.prompt}</legend>
            {item.choices.map(choice => (
              <label key={choice.id} className={`glossary-choice${feedback?.correctChoiceId === choice.id ? " is-correct" : ""}${feedback && feedback.selectedChoiceId === choice.id && !feedback.correct ? " is-incorrect" : ""}`}>
                <input type="radio" name={item.id} value={choice.id} checked={answers[item.id] === choice.id} onChange={() => setAnswers(prev => ({ ...prev, [item.id]: choice.id }))} />
                <span>{choice.text}</span>
              </label>
            ))}
            {feedback && (
              <p className="glossary-feedback">
                <strong style={{ display: "block", marginBottom: 4, color: "var(--text)" }}>{feedback.correct ? "정답" : "오답"}</strong>
                {feedback.explanation}
              </p>
            )}
          </fieldset>
        );
      })}
      {quiz && quiz.questions.length > 0 && (
        <div className="glossary-quiz-actions">
          {!result ? (
            <button type="button" className="btn btn-primary" disabled={grading || Object.keys(answers).length !== quiz.questions.length} onClick={grade}>
              {grading ? "채점 중…" : "채점하기"}
            </button>
          ) : (
            <>
              <strong>{result.correctCount} / {result.total}개 정답, {result.scorePercent}점</strong>
              <button type="button" className="btn btn-secondary" onClick={() => void load()}>새 문제 풀기</button>
            </>
          )}
          <small>{quiz.notice}</small>
        </div>
      )}
    </section>
  );
}
